import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RESPONSE } from '../../../common/constants/response.constant';
import { AppException } from '../../../common/exceptions/app-exception';
import { CacheService } from '../../../common/modules/cache/cache.service';
import { StorageService } from '../../../common/modules/storage/storage.service';
import { SingleRunner } from '../../../common/modules/utils/single-runner.service';
import { RestResponse } from '../../../common/rest-response';
import { Bundle } from '../../../entities/Bundle';
import { BundleLink } from '../../../entities/BundleLink';
import { NativeVersion } from '../../../entities/NativeVersion';
import { TargetBundle } from '../../../entities/TargetBundle';
import { User } from '../../../entities/User';
import { AuthRequest } from '../../auth/guards/interface/auth-request.interface';
import { CreateUserQueueService } from '../../auth/services/create-user-queue.service';
import { BUNDLE_CACHE_KEY } from '../constants/bundle-cache-key.constant';
import { DetailNativeVersion } from '../dto/bundle/detail-native-version.dto';
import { GetBundleRequest } from '../dto/bundle/get-bundle-request.dto';
import { GetBundleResponse } from '../dto/bundle/get-bundle-response.dto';
import { UserTargetBundleService } from '../services/user-target-bundle.service';

@Injectable()
export class GetBundleLinksHandler {
  private readonly logger = new Logger(GetBundleLinksHandler.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly storageService: StorageService,
    private readonly createUserQueueService: CreateUserQueueService,
    private readonly cacheService: CacheService,
    private readonly singleRunner: SingleRunner,
    private readonly userTargetBundleService: UserTargetBundleService,
  ) {}

  public async handle(
    getBundleRequest: GetBundleRequest,
    request: AuthRequest,
  ): Promise<RestResponse<GetBundleResponse>> {
    const tokenPayload = request.tokenPayload;
    if (!tokenPayload) {
      throw new AppException('Token is incorrect', 401, 401);
    }

    this.logger.log(`Get bundle, by: ${tokenPayload.getUsername()}`);

    const nativeVersionId = tokenPayload.getNativeVersionId();
    if (!nativeVersionId) {
      throw new AppException('Token is incorrect', 401, 401);
    }

    const platform = tokenPayload.getPlatform();
    if (!platform) {
      throw new AppException('Token is incorrect', 401, 401);
    }

    const bundleId = getBundleRequest.getBundleId();
    let cloudIds = await this.getBundleCloudIds(nativeVersionId, bundleId);

    if (cloudIds) {
      this.initAndPushUpdateUserToQueue(
        bundleId,
        tokenPayload.getUsername(),
        nativeVersionId,
      );

      const signLinks = await this.storageService.getSignLinks(cloudIds);
      const getBundleResponse = new GetBundleResponse(signLinks);
      const restResponse = new RestResponse(
        RESPONSE.COMMON.SUCCESS.code,
        RESPONSE.COMMON.SUCCESS.message,
        getBundleResponse,
      );
      return restResponse;
    }

    const userTargetBundleId =
      await this.userTargetBundleService.getUserTargetBundleId(
        tokenPayload.getUsername(),
        nativeVersionId,
        platform,
      );

    if (userTargetBundleId === bundleId) {
      // Bundle được chọn riêng cho máy này nên không cần là target chung
      await this.cacheBundleCloudIds(nativeVersionId, bundleId);
    } else {
      await this.singleRunner.run(
        BUNDLE_CACHE_KEY.GET_BUNDLE_PENDING_KEY(nativeVersionId, bundleId),
        async () => {
          const nativeVersion = await this.dataSource.manager
            .createQueryBuilder(NativeVersion, 'nativeVersion')
            .innerJoinAndMapMany(
              'nativeVersion.bundles',
              Bundle,
              'bundle',
              'bundle.nativeVersionId = nativeVersion.id',
            )
            .leftJoinAndMapMany(
              'nativeVersion.targetBundles',
              TargetBundle,
              'targetBundle',
              'targetBundle.nativeVersionId = nativeVersion.id',
            )
            .where('nativeVersion.id = :nativeVersionId', {
              nativeVersionId: nativeVersionId,
            })
            .andWhere('bundle.id = targetBundle.bundleId')
            .andWhere('bundle.id = :bundleId', {
              bundleId: bundleId,
            })
            .andWhere('bundle.platform = :platform', {
              platform: platform,
            })
            .getOne();

          if (!nativeVersion) {
            throw new AppException('Bundle is not found', 1, 400);
          }

          const detailNativeVersion = nativeVersion as DetailNativeVersion;

          if (!detailNativeVersion.targetBundles.length) {
            throw new AppException('Bundle is not found', 2, 400);
          }

          await this.cacheBundleCloudIds(nativeVersionId, bundleId);
        },
      );
    }

    cloudIds = await this.getBundleCloudIds(nativeVersionId, bundleId);

    if (!cloudIds) {
      throw new AppException('Internal server error', 2, 500);
    }

    this.initAndPushUpdateUserToQueue(
      bundleId,
      tokenPayload.getUsername(),
      nativeVersionId,
    );

    const signLinks = await this.storageService.getSignLinks(cloudIds);

    const getBundleResponse = new GetBundleResponse(signLinks);
    const restResponse = new RestResponse(
      RESPONSE.COMMON.SUCCESS.code,
      RESPONSE.COMMON.SUCCESS.message,
      getBundleResponse,
    );
    return restResponse;
  }

  private async getBundleCloudIds(nativeVersionId: string, bundleId: string) {
    return await this.cacheService.get<string[]>(
      BUNDLE_CACHE_KEY.GET_BUNDLE_KEY(nativeVersionId, bundleId),
    );
  }

  private async cacheBundleCloudIds(nativeVersionId: string, bundleId: string) {
    const bundleLinks = await this.dataSource.manager.find(BundleLink, {
      where: {
        bundleId: bundleId,
      },
      order: {
        index: 'ASC',
      },
    });

    if (bundleLinks.length == 0) {
      throw new AppException('Bundle link list is empty', 2, 400);
    }

    const cloudIds = bundleLinks.map((bundleLink) => {
      return bundleLink.cloudId;
    });

    await this.cacheService.set(
      BUNDLE_CACHE_KEY.GET_BUNDLE_KEY(nativeVersionId, bundleId),
      cloudIds,
    );
  }

  private initAndPushUpdateUserToQueue(
    bundleId: string,
    username: string,
    nativeVerionId: string,
  ) {
    const user = new User();
    user.createAt = new Date();
    user.updateAt = new Date();
    user.currentBundleId = bundleId;
    user.deviceId = username;
    user.nativeVersionId = nativeVerionId;
    this.createUserQueueService.push(user);
  }
}
