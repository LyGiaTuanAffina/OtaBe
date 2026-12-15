import { Injectable, Logger } from '@nestjs/common';
import {
  DataSource,
  EntityTarget,
  FindOptionsWhere,
  Like,
  ObjectLiteral,
} from 'typeorm';
import { Platform } from '../../common/enum/platform.enum';
import { AppException } from '../../common/exceptions/app-exception';
import { CacheService } from '../../common/modules/cache/cache.service';
import { EncryptionService } from '../../common/modules/encryption/encryption.service';
import { StorageService } from '../../common/modules/storage/storage.service';
import { SingleRunner } from '../../common/modules/utils/single-runner.service';
import { RestResponse } from '../../common/rest-response';
import { App } from '../../entities/App';
import { Bundle } from '../../entities/Bundle';
import { BundleFailHistory } from '../../entities/BundleFailHistory';
import { BundleLink } from '../../entities/BundleLink';
import { NativeVersion } from '../../entities/NativeVersion';
import { TargetBundle } from '../../entities/TargetBundle';
import { User } from '../../entities/User';
import { AuthRequest } from '../auth/guards/interface/auth-request.interface';
import { CreateUserQueueService } from '../auth/services/create-user-queue.service';
import { PublicEventService } from '../event/services/public-event.service';
import { BundleStatusManager } from './bundle-status-manager';
import { CreateAppRequest } from './dto/app/create-app-request.dto';
import { GetAppsRequest } from './dto/app/get-apps-request.dto';
import { BaseGetRequest } from './dto/base/base-get-request.dto';
import { BaseGetResponse } from './dto/base/base-get-response.dto';
import { CloneInstallPackageRequest } from './dto/bundle/clone-install-package-request.dto';
import { CreateBundleRequest } from './dto/bundle/create-bundle-request.dto';
import { CreateTargetBundleRequest } from './dto/bundle/create-target-bundle-request.dto';
import { DetailNativeVersion } from './dto/bundle/detail-native-version.dto';
import { GetBundleIdResponse } from './dto/bundle/get-bundle-id-response.dto';
import { GetBundleRequest } from './dto/bundle/get-bundle-request.dto';
import { GetBundleResponse } from './dto/bundle/get-bundle-response.dto';
import { GetBundlesRequest } from './dto/bundle/get-bundles-request.dto';
import { DetailBundle } from './dto/bundle/detail-bundle.dto';
import { BundleEvent, BundleEventType } from './dto/event/bundle-event.dto';
import { CreateNativeVersionRequest } from './dto/native-version/create-native-version-request.dto';
import { CreateNativeVersionResponse } from './dto/native-version/create-native-version-response.dto';
import { GetNativeVersionsRequest } from './dto/native-version/get-native-versions-request.dto';
import { BundleLocalSourceService } from './services/bundle-local-source.service';
import { BundleSourceHostingService } from './services/bundle-source-hosting.service';

type WhereType<T> = FindOptionsWhere<T> | FindOptionsWhere<T>[] | undefined;

@Injectable()
export class BundleService {
  constructor(
    private readonly bundleStatusManager: BundleStatusManager,
    private readonly bundleSourceHostingService: BundleSourceHostingService,
    private readonly bundleLocalSourceService: BundleLocalSourceService,
    private readonly dataSource: DataSource,
    private readonly storageService: StorageService,
    private readonly encryptionService: EncryptionService,
    private readonly createUserQueueService: CreateUserQueueService,
    private readonly cacheService: CacheService,
    private readonly singleRunner: SingleRunner,
    private readonly publicEventService: PublicEventService,
  ) {}

  private readonly logger = new Logger(BundleService.name);
  private readonly GET_BUNDLE_ID_PENDING_KEY = (
    nativeVersionId: string,
    platform: Platform,
  ) => {
    return `GET_BUNDLE_ID_PENDING:nativeVersionId-${nativeVersionId}:platform:${platform}`;
  };
  private readonly GET_BUNDLE_ID_KEY = (
    nativeVersionId: string,
    platform: Platform,
  ) => {
    return `GET_BUNDLE_ID:nativeVersionId-${nativeVersionId}:platform-${platform}`;
  };
  private readonly GET_BUNDLE_KEY = (
    nativeVerionId: string,
    bundleId: string,
  ) => {
    return `GET_BUNDLE:nativeVersionId-${nativeVerionId}:bundleId-${bundleId}`;
  };
  private readonly GET_BUNDLE_PENDING_KEY = (
    nativeVerionId: string,
    bundleId: string,
  ) => {
    return `GET_BUNDLE_PENDING:nativeVersionId-${nativeVerionId}:bundleId-${bundleId}`;
  };

  private readonly response = {
    cloneAndInstallPackage: {
      available: {
        code: 1,
        message: 'Source start being pull',
      },
      other: {
        code: 2,
        message: 'System is busy',
      },
    },
    getSourceStatus: {
      available: {
        code: 1,
        message: 'System is available',
      },
      clearing: {
        code: 2,
        message: 'Source is being cleared',
      },
      clear_success: {
        code: 3,
        message: 'Source is cleard',
      },
    },
    buildBundle: {
      installSuccess: {
        code: 1,
        message: 'Install success',
      },
      other: {
        code: 2,
        message: 'System is busy',
      },
    },
  };

  private log(message: string) {
    const bundleEvent = new BundleEvent(
      this.bundleStatusManager.getStatus(),
      message,
    );
    this.bundleStatusManager.addBundleEvent(bundleEvent);
    this.publicEventService.sendBundleStatus({
      [bundleEvent.getStatus()]: [bundleEvent],
    });
  }

  private async insertBundleFailHistory(reason: string) {
    try {
      const bundleFailHistory = new BundleFailHistory();

      bundleFailHistory.reason = reason;
      bundleFailHistory.createdAt = new Date();
      bundleFailHistory.bundleStatus = this.bundleStatusManager.getStatus();
      bundleFailHistory.branch =
        this.bundleStatusManager.currentSourceInfo.branch;
      bundleFailHistory.nativeVersionId =
        this.bundleStatusManager.currentSourceInfo.nativeVersionId;
      bundleFailHistory.commit =
        this.bundleStatusManager.currentSourceInfo.commit;
      bundleFailHistory.bundleVersion =
        this.bundleStatusManager.currentSourceInfo.bundleVersion;
      bundleFailHistory.platform =
        this.bundleStatusManager.currentSourceInfo.platform;

      await this.dataSource.manager.save(BundleFailHistory, bundleFailHistory);
    } catch (e: any) {
      this.logger.error(`Create bundle fail history ${e.message}`);
    }
  }

  public async cloneAndInstallPackage(
    cloneInstallPackageRequest: CloneInstallPackageRequest,
  ): Promise<RestResponse<null>> {
    if (
      this.bundleStatusManager.getStatus() !==
      BundleStatusManager.Status.AVAILABLE
    ) {
      throw new AppException('Cannot clone and install package', 2, 400);
    }

    this.bundleStatusManager.goNextStatus();
    this.log('Validate data');
    setTimeout(async () => {
      try {
        const nativeVersion = await this.dataSource.manager.findOneBy(
          NativeVersion,
          {
            id: cloneInstallPackageRequest.getNativeVersionId(),
          },
        );

        if (!nativeVersion) {
          throw new AppException(
            `Native version is not found, Native version id: ${cloneInstallPackageRequest.getNativeVersionId()}`,
            3,
            400,
          );
        }

        const app = await this.dataSource.manager.findOneBy(App, {
          id: nativeVersion.appId,
        });

        if (!app) {
          throw new AppException(
            `App is not found, App id: ${nativeVersion.appId}`,
            4,
            400,
          );
        }

        await this.bundleLocalSourceService.clearOldSource((data) => {
          this.log(data);
        });

        const commit = await this.bundleSourceHostingService.cloneSource(
          app.repoLink,
          cloneInstallPackageRequest.getBranch(),
          (data) => {
            this.log(data);
          },
        );

        await this.bundleLocalSourceService.installSourceModules((data) => {
          this.log(data);
        });

        this.bundleStatusManager.currentSourceInfo.branch =
          cloneInstallPackageRequest.getBranch();
        this.bundleStatusManager.currentSourceInfo.commit = commit;
        this.bundleStatusManager.currentSourceInfo.nativeVersionId =
          cloneInstallPackageRequest.getNativeVersionId();
        this.bundleStatusManager.currentSourceInfo.bundleVersion =
          cloneInstallPackageRequest.getBundleVersion();
        this.bundleStatusManager.currentSourceInfo.platform =
          cloneInstallPackageRequest.getPlatform();

        this.bundleStatusManager.goNextStatus();
        this.log('Install success');

        this.logger.log('Finish clone and install package');
      } catch (e: any) {
        this.logger.error(
          `Fail clone and install, Message: ${e.message}, ${this.bundleStatusManager.getStatus()}`,
        );
        this.bundleStatusManager.markFail();
        await this.insertBundleFailHistory(e.message);
      }
    });

    return new RestResponse(1, 'Start clone and install package', null);
  }

  public getSourceStatus(): RestResponse<String | null> {
    switch (this.bundleStatusManager.getStatus()) {
      case BundleStatusManager.Status.AVAILABLE: {
        const restResponse = new RestResponse(1, 'System is available', null);
        return restResponse;
      }

      case BundleStatusManager.Status.CLEARING: {
        const restResponse = new RestResponse(
          2,
          'Source is being cleared',
          null,
        );
        return restResponse;
      }

      case BundleStatusManager.Status.CLEAR_FAIL: {
        const restResponse = new RestResponse(
          3,
          'Source is cleared fail',
          null,
        );
        return restResponse;
      }

      case BundleStatusManager.Status.CLONING: {
        const restResponse = new RestResponse(
          4,
          'Source is being cloned',
          null,
        );
        return restResponse;
      }

      case BundleStatusManager.Status.CLONE_FAIL: {
        const restResponse = new RestResponse(5, 'Source is cloned fail', null);
        return restResponse;
      }

      case BundleStatusManager.Status.INSTALLING: {
        const restResponse = new RestResponse(
          6,
          "Source's package is being installed",
          null,
        );
        return restResponse;
      }

      case BundleStatusManager.Status.INSTALL_SUCCESS: {
        const restResponse = new RestResponse(
          7,
          "Source's package is installed success",
          null,
        );
        return restResponse;
      }

      case BundleStatusManager.Status.INSTALL_FAIL: {
        const restResponse = new RestResponse(
          8,
          "Source's package is installed fail",
          null,
        );
        return restResponse;
      }

      case BundleStatusManager.Status.BUNDLING: {
        const restResponse = new RestResponse(
          9,
          'Source is being bundled',
          null,
        );
        return restResponse;
      }

      case BundleStatusManager.Status.BUNDLE_SUCCESS: {
        const restResponse = new RestResponse(
          10,
          'Source is bundled success',
          null,
        );
        return restResponse;
      }

      case BundleStatusManager.Status.BUNDLE_FAIL: {
        const restResponse = new RestResponse(
          11,
          'Source is bundled fail',
          null,
        );
        return restResponse;
      }

      case BundleStatusManager.Status.VALIDATING_DATA: {
        const restResponse = new RestResponse(
          12,
          'System start validate data',
          null,
        );
        return restResponse;
      }

      case BundleStatusManager.Status.START_BUNDLE: {
        const restResponse = new RestResponse(
          13,
          'System start bundling',
          null,
        );
        return restResponse;
      }

      case BundleStatusManager.Status.BUNDLE_UPLOAD_FAIL: {
        const restResponse = new RestResponse(14, 'Bundle upload fail', null);
        return restResponse;
      }

      case BundleStatusManager.Status.BUNDLE_UPLOADING: {
        const restResponse = new RestResponse(
          15,
          'System start bundling',
          null,
        );
        return restResponse;
      }

      case BundleStatusManager.Status.BUNDLE_UPLOAD_SUCCESS: {
        const response = new RestResponse(16, 'Upload bundle success', null);
        return response;
      }

      case BundleStatusManager.Status.VALIDATE_DATA_FAIL: {
        const response = new RestResponse(17, 'Validate data fail', null);
        return response;
      }

      case BundleStatusManager.Status.DECODING_ENV: {
        const response = new RestResponse(18, 'Decoding env', null);
        return response;
      }

      case BundleStatusManager.Status.DECODE_ENV_FAIL: {
        const response = new RestResponse(19, 'Decode fail', null);
        return response;
      }
    }
  }

  private async createBundle(cloudIds: string[], version: string) {
    this.logger.log(`Start insert bundle record to db`);

    const bundle = new Bundle();
    bundle.version = version;
    bundle.branch = this.bundleStatusManager.currentSourceInfo.branch;
    bundle.commit = this.bundleStatusManager.currentSourceInfo.commit;
    bundle.nativeVersionId =
      this.bundleStatusManager.currentSourceInfo.nativeVersionId;
    bundle.createdAt = new Date();
    bundle.platform = this.bundleStatusManager.currentSourceInfo.platform;

    const bundleLinks: BundleLink[] = [];
    for (const cloudId of cloudIds) {
      const bundleLink = new BundleLink();
      bundleLink.createdAt = new Date();
      bundleLink.cloudId = cloudId;
      bundleLinks.push(bundleLink);
    }

    await this.dataSource.transaction(async (manager) => {
      const newBundle = await manager.save(Bundle, bundle);
      let order = 1;
      for (const bundleLink of bundleLinks) {
        bundleLink.bundleId = newBundle.id;
        bundleLink.index = `${order}`;
        order++;
        await manager.save(BundleLink, bundleLink);
      }
    });
  }

  private decodeEnv(env: string): Record<string, string> {
    return JSON.parse(Buffer.from(env, 'base64').toString('utf-8'));
  }

  public async buildBundleAndUpload(createBundleRequest: CreateBundleRequest) {
    if (
      this.bundleStatusManager.getStatus() !==
      BundleStatusManager.Status.INSTALL_SUCCESS
    ) {
      throw new AppException('Cannot build bundle and upload bundle', 2, 400);
    }

    this.bundleStatusManager.goNextStatus();
    setTimeout(async () => {
      try {
        this.bundleStatusManager.goNextStatus();
        const env = this.decodeEnv(createBundleRequest.getEnv());
        const platform = this.bundleStatusManager.currentSourceInfo.platform;
        const bundleVersion =
          this.bundleStatusManager.currentSourceInfo.bundleVersion;

        this.logger.log('Start build bundle');
        await this.bundleLocalSourceService.buildBundle(
          env,
          platform,
          (data) => {
            this.log(data);
          },
        );

        this.logger.log('Start upload file');
        this.bundleStatusManager.goNextStatus();
        const ids = await this.storageService.uploadFile(platform);

        this.logger.log('Start create bundle');
        await this.createBundle(ids, bundleVersion);

        this.logger.log('Finish build bundle and upload bundle');
        this.bundleStatusManager.goNextStatus();
      } catch (e: any) {
        this.logger.error(`Fail build bundle ${e.message}`);
        this.bundleStatusManager.markFail();
        await this.insertBundleFailHistory(e.message);
      }
    });

    return new RestResponse(1, 'Start build bundle and upload bundle', null);
  }

  public rollbackSourceStatus(isReset: boolean) {
    if (isReset) {
      this.logger.log('Start reset');
      this.bundleStatusManager.resetStatus();
      const restResponse = new RestResponse(1, 'Reset success', null);
      return restResponse;
    }
    this.logger.log('Start rollback');
    this.bundleStatusManager.rollbackStatus();
    const restResponse = new RestResponse(2, 'Rollback success', null);
    return restResponse;
  }

  public async createApp(
    createAppRequest: CreateAppRequest,
  ): Promise<RestResponse<App | null>> {
    const app = new App();
    app.name = createAppRequest.getName();
    app.repoLink = createAppRequest.getRepoLink();
    app.description = createAppRequest.getDescription() ?? null;
    app.createdAt = new Date();
    const newApp = await this.dataSource.manager.save(App, app);
    const restResponse = new RestResponse(1, 'SUCCESS', newApp);
    this.logger.log(`Create app success, app id: ${newApp.id}`);
    return restResponse;
  }

  public async createNativeVersion(
    createNativeVersionRequest: CreateNativeVersionRequest,
  ) {
    const foundApp = await this.dataSource.manager.findOneBy(App, {
      id: createNativeVersionRequest.getAppId(),
    });

    if (!foundApp) {
      throw new AppException(
        `Create native version fail, App not found, App id: ${createNativeVersionRequest.getAppId()}`,
        1,
        400,
      );
    }

    const nativeVersion = new NativeVersion();
    nativeVersion.appId = createNativeVersionRequest.getAppId();
    nativeVersion.description =
      createNativeVersionRequest.getDescription() ?? null;
    nativeVersion.version = createNativeVersionRequest.getVersion();
    nativeVersion.createAt = new Date();
    const rawPassword = createNativeVersionRequest.getPassword();
    nativeVersion.password =
      await this.encryptionService.hashPassword(rawPassword);

    const newNativeVersion = this.dataSource.manager.create(
      NativeVersion,
      nativeVersion,
    );

    await this.dataSource.manager.save(NativeVersion, newNativeVersion);

    const createNativeVersionResponse = new CreateNativeVersionResponse(
      newNativeVersion.id,
      newNativeVersion.version,
      newNativeVersion.appId,
      newNativeVersion.createAt,
      newNativeVersion.description,
    );

    const restResponse = new RestResponse(
      1,
      'Success',
      createNativeVersionResponse,
    );
    return restResponse;
  }

  public async getSourceBranchs(appId: string) {
    if (!appId) {
      throw new AppException(
        'Get source branch fail, App id is required',
        1,
        400,
      );
    }
    const foundApp = await this.dataSource.manager.findOneBy(App, {
      id: appId,
    });
    if (!foundApp) {
      throw new AppException('App is not found', 2, 400);
    }
    const getBranchsResponse =
      await this.bundleSourceHostingService.getSourceBranchs(foundApp.repoLink);

    return new RestResponse(1, 'Success', getBranchsResponse);
  }

  public async createTargetBundle(
    createTargetBundleRequest: CreateTargetBundleRequest,
  ) {
    const nativeVerionId = createTargetBundleRequest.getNativeVersionId();
    const bundleId = createTargetBundleRequest.getBundleId();

    this.logger.log(
      `Start create target bundle, bundleId: ${bundleId}, nativeVersionId: ${nativeVerionId}`,
    );

    const bundle = await this.dataSource.manager.findOneBy(Bundle, {
      id: bundleId,
    });

    if (!bundle) {
      this.logger.error(
        `Fail create target bundle, Message: Bundle is not found, bundleId: ${bundleId}, nativeVersionId: ${nativeVerionId}`,
      );
      throw new AppException('Bundle is not found', 1, 400);
    }

    if (bundle.nativeVersionId !== nativeVerionId) {
      this.logger.error(
        `Fail create target bundle, Message: Bundle is not belong to native version, bundleId: ${bundleId}, nativeVersionId: ${nativeVerionId}`,
      );
      throw new AppException('Bundle is not belong to native version', 2, 400);
    }

    const platform =
      bundle.platform === 'android' ? Platform.ANDROID : Platform.IOS;

    let targetBundle = await this.dataSource.manager.findOneBy(TargetBundle, {
      nativeVersionId: nativeVerionId,
      platform: platform,
    });

    if (!targetBundle) {
      targetBundle = new TargetBundle();
      targetBundle.nativeVersionId = nativeVerionId;
      targetBundle.createdAt = new Date();
    }

    targetBundle.bundleId = bundleId;
    targetBundle.platform = platform;
    targetBundle.updatedAt = new Date();
    targetBundle = await this.dataSource.manager.save(
      TargetBundle,
      targetBundle,
    );

    const bundleIdKey = this.GET_BUNDLE_ID_KEY(nativeVerionId, platform);
    await this.cacheService.delete(bundleIdKey);

    return new RestResponse(1, 'Create target bundle success', targetBundle);
  }

  private async getBundleCloudIds(nativeVersionId: string, bundleId: string) {
    return await this.cacheService.get<string[]>(
      this.GET_BUNDLE_KEY(nativeVersionId, bundleId),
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

  public async getBundleLinks(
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
      const restResponse = new RestResponse(1, 'Success', getBundleResponse);
      return restResponse;
    }

    await this.singleRunner.run(
      this.GET_BUNDLE_PENDING_KEY(nativeVersionId, bundleId),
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
          this.GET_BUNDLE_KEY(nativeVersionId, bundleId),
          cloudIds,
        );
      },
    );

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
    const restResponse = new RestResponse(1, 'Success', getBundleResponse);
    return restResponse;
  }

  public async getBundleId(request: AuthRequest) {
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

    let bundleId = await this.cacheService.get<string>(
      this.GET_BUNDLE_ID_KEY(nativeVersionId, platform),
    );

    if (bundleId) {
      const getBundleIdResponse = new GetBundleIdResponse(bundleId);
      const response = new RestResponse(1, 'Success', getBundleIdResponse);
      return response;
    }

    await this.singleRunner.run(
      this.GET_BUNDLE_ID_PENDING_KEY(nativeVersionId, platform),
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

        const bundleId = detailNativeVersion.targetBundles[0].bundleId;
        await this.cacheService.set(
          this.GET_BUNDLE_ID_KEY(nativeVersionId, platform),
          bundleId,
        );
      },
    );

    bundleId = await this.cacheService.get<string>(
      this.GET_BUNDLE_ID_KEY(nativeVersionId, platform),
    );

    if (!bundleId) {
      throw new AppException('Internal server error', 2, 500);
    }

    const getBundleIdResponse = new GetBundleIdResponse(bundleId);
    const response = new RestResponse(1, 'Success', getBundleIdResponse);
    return response;
  }

  public uploadBundleAgain() {
    if (
      this.bundleStatusManager.getStatus() !==
      BundleStatusManager.Status.BUNDLE_SUCCESS
    ) {
      throw new AppException('Can not upload bundle', 1, 400);
    }

    this.bundleStatusManager.goNextStatus();
    setTimeout(async () => {
      try {
        const platform = this.bundleStatusManager.currentSourceInfo.platform;
        const bundleVersion =
          this.bundleStatusManager.currentSourceInfo.bundleVersion;
        const urls = await this.storageService.uploadFile(platform);
        await this.createBundle(urls, bundleVersion);
        this.bundleStatusManager.goNextStatus();
      } catch (e: any) {
        this.logger.error(`Fail upload bundle again ${e.message}`);
        this.bundleStatusManager.markFail();
        await this.insertBundleFailHistory(e.message);
      }
    });
    return new RestResponse(1, 'Start upload bundle', null);
  }

  private async baseGetHandle<T extends ObjectLiteral>(
    entityTarget: EntityTarget<T>,
    baseGetRequest: BaseGetRequest,
    where: WhereType<T>,
  ) {
    const from = Number(baseGetRequest.getFrom() ?? 0);
    const quanity = Number(baseGetRequest.getQuanity() ?? 10);

    const [entities, entitiesQuanity] =
      await this.dataSource.manager.findAndCount(entityTarget, {
        skip: from,
        take: quanity,
        where: where,
      });

    const baseGetResponse = new BaseGetResponse(entities, entitiesQuanity);

    return baseGetResponse;
  }

  public async getApps(getAppsRequest: GetAppsRequest) {
    const where: WhereType<App> = {};

    const name = getAppsRequest.getName();
    if (name) {
      where.name = Like(`%${getAppsRequest.getName()}%`);
    }

    const baseGetResponse = await this.baseGetHandle(
      App,
      getAppsRequest,
      where,
    );

    const restResponse = new RestResponse(1, 'Success', baseGetResponse);
    return restResponse;
  }

  public async getNativeVersions(
    getNativeVersionsRequest: GetNativeVersionsRequest,
  ) {
    const where: WhereType<NativeVersion> = {};
    const appId = getNativeVersionsRequest.getAppId();

    if (!appId) {
      throw new AppException('App id is required', 2, 400);
    }

    where.appId = appId;

    const version = getNativeVersionsRequest.getVersion();
    if (version) {
      where.version = Like(`%${getNativeVersionsRequest.getVersion()}%`);
    }

    const baseGetResponse = await this.baseGetHandle(
      NativeVersion,
      getNativeVersionsRequest,
      where,
    );
    const restResponse = new RestResponse(1, 'Success', baseGetResponse);
    return restResponse;
  }

  public async getBundles(getBundlesRequest: GetBundlesRequest) {
    const from = Number(getBundlesRequest.getFrom() ?? 0);
    const quanity = Number(getBundlesRequest.getQuanity() ?? 10);

    const bundles = (await this.dataSource.manager
      .createQueryBuilder(Bundle, 'bundle')
      .leftJoinAndMapMany(
        'bundle.bundleLink',
        BundleLink,
        'bundleLink',
        'bundleLink.bundleId = bundle.id',
      )
      .where('nativeVersion.id = :nativeVersionId', {})
      .offset(from)
      .limit(quanity)
      .getMany()) as DetailBundle[];

    const bundleQuanity = await this.dataSource.manager.count(Bundle);
    const baseGetResponse = new BaseGetResponse(bundles, bundleQuanity);
    return new RestResponse(1, 'Success', baseGetResponse);
  }
}
