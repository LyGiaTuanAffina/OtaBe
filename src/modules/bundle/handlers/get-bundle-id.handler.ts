import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RESPONSE } from '../../../common/constants/response.constant';
import { Platform } from '../../../common/enum/platform.enum';
import { AppException } from '../../../common/exceptions/app-exception';
import { CacheService } from '../../../common/modules/cache/cache.service';
import { SingleRunner } from '../../../common/modules/utils/single-runner.service';
import { RestResponse } from '../../../common/rest-response';
import { Bundle } from '../../../entities/Bundle';
import { NativeVersion } from '../../../entities/NativeVersion';
import { TargetBundle } from '../../../entities/TargetBundle';
import { AuthRequest } from '../../auth/guards/interface/auth-request.interface';
import { BUNDLE_CACHE_KEY } from '../constants/bundle-cache-key.constant';
import { DetailNativeVersion } from '../dto/bundle/detail-native-version.dto';
import { GetBundleIdResponse } from '../dto/bundle/get-bundle-id-response.dto';
import { UserTargetBundleService } from '../services/user-target-bundle.service';

@Injectable()
export class GetBundleIdHandler {
  private readonly logger = new Logger(GetBundleIdHandler.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly cacheService: CacheService,
    private readonly singleRunner: SingleRunner,
    private readonly userTargetBundleService: UserTargetBundleService,
  ) {}

  public async handle(request: AuthRequest) {
    const tokenPayload = request.tokenPayload;
    if (!tokenPayload) {
      throw new AppException('Token is incorrect', 401, 401);
    }

    const nativeVersionId = tokenPayload.getNativeVersionId();
    if (!nativeVersionId) {
      throw new AppException('Token is incorrect', 401, 401);
    }

    const platform = tokenPayload.getPlatform();

    if (!platform) {
      throw new AppException('Token is incorrect', 401, 401);
    }

    this.logger.log(`Get bundle id, by: ${tokenPayload.getUsername()}`);

    const bundleId =
      (await this.getBundleIdFromUser(
        tokenPayload.getUsername(),
        nativeVersionId,
        platform,
      )) ?? (await this.getBundleIdFromTargetBundle(nativeVersionId, platform));

    return new RestResponse(
      RESPONSE.COMMON.SUCCESS.code,
      RESPONSE.COMMON.SUCCESS.message,
      new GetBundleIdResponse(bundleId),
    );
  }

  // Bundle chọn riêng cho máy, null nghĩa là máy dùng target chung
  private async getBundleIdFromUser(
    deviceId: string,
    nativeVersionId: string,
    platform: Platform,
  ): Promise<string | null> {
    return await this.userTargetBundleService.getUserTargetBundleId(
      deviceId,
      nativeVersionId,
      platform,
    );
  }

  // Target chung của native version và platform, ưu tiên lấy từ cache
  private async getBundleIdFromTargetBundle(
    nativeVersionId: string,
    platform: Platform,
  ): Promise<string> {
    const cacheKey = BUNDLE_CACHE_KEY.GET_BUNDLE_ID_KEY(
      nativeVersionId,
      platform,
    );

    const cachedBundleId = await this.cacheService.get<string>(cacheKey);
    if (cachedBundleId) {
      return cachedBundleId;
    }

    const versionKey = BUNDLE_CACHE_KEY.TARGET_VERSION_KEY(
      nativeVersionId,
      platform,
    );
    const targetVersion = await this.cacheService.get<string>(versionKey);

    return await this.singleRunner.run(
      BUNDLE_CACHE_KEY.GET_BUNDLE_ID_PENDING_KEY(
        nativeVersionId,
        platform,
        targetVersion,
      ),
      async () => {
        const bundleId = await this.findTargetBundleId(
          nativeVersionId,
          platform,
        );
        // Target đã bị đổi trong lúc đọc db thì không ghi giá trị cũ vào cache
        const currentVersion = await this.cacheService.get<string>(versionKey);
        if (currentVersion === targetVersion) {
          await this.cacheService.set(cacheKey, bundleId);
        }
        return bundleId;
      },
    );
  }

  private async findTargetBundleId(
    nativeVersionId: string,
    platform: Platform,
  ): Promise<string> {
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

    return detailNativeVersion.targetBundles[0].bundleId;
  }
}
