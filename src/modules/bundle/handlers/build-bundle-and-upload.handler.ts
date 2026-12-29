import { Injectable, Logger } from '@nestjs/common';
import { RESPONSE } from '../../../common/constants/response.constant';
import { AppException } from '../../../common/exceptions/app-exception';
import { StorageService } from '../../../common/modules/storage/storage.service';
import { RestResponse } from '../../../common/rest-response';
import { BundleStatusManager } from '../bundle-status-manager';
import { CreateBundleRequest } from '../dto/bundle/create-bundle-request.dto';
import { BundleBuildSupportService } from '../services/bundle-build-support.service';
import { BundleLocalSourceService } from '../services/bundle-local-source.service';

@Injectable()
export class BuildBundleAndUploadHandler {
  private readonly logger = new Logger(BuildBundleAndUploadHandler.name);

  constructor(
    private readonly bundleStatusManager: BundleStatusManager,
    private readonly bundleLocalSourceService: BundleLocalSourceService,
    private readonly storageService: StorageService,
    private readonly bundleBuildSupportService: BundleBuildSupportService,
  ) {}

  public async handle(createBundleRequest: CreateBundleRequest) {
    if (
      this.bundleStatusManager.getStatus() !==
      BundleStatusManager.Status.INSTALL_SUCCESS
    ) {
      throw new AppException('Cannot build bundle and upload bundle', 2, 400);
    }

    this.bundleStatusManager.goNextStatus();
    this.bundleBuildSupportService.log('Start bundle');
    setTimeout(async () => {
      try {
        this.bundleStatusManager.goNextStatus();
        this.bundleBuildSupportService.log('Decoding env');
        const env = this.decodeEnv(createBundleRequest.getEnv());
        const platform = this.bundleStatusManager.currentSourceInfo.platform;
        const bundleVersion =
          this.bundleStatusManager.currentSourceInfo.bundleVersion;

        this.logger.log('Start build bundle');
        await this.bundleLocalSourceService.buildBundle(
          env,
          platform,
          (data) => {
            this.bundleBuildSupportService.log(data);
          },
        );

        this.logger.log('Start upload file');
        this.bundleStatusManager.goNextStatus();
        this.bundleBuildSupportService.log('Start upload bundle');
        const ids = await this.storageService.uploadFile(platform);

        this.logger.log('Start create bundle');
        await this.bundleBuildSupportService.createBundle(ids, bundleVersion);

        this.logger.log('Finish build bundle and upload bundle');
        this.bundleStatusManager.goNextStatus();
        this.bundleBuildSupportService.log('Upload bundle success');
      } catch (e: any) {
        this.logger.error(`Fail build bundle ${e.message}`);
        this.bundleStatusManager.markFail();
        this.bundleBuildSupportService.log(e.message);
        await this.bundleBuildSupportService.insertBundleFailHistory(e.message);
      }
    });

    return new RestResponse(
      RESPONSE.BUNDLE.START_BUILD_UPLOAD.code,
      RESPONSE.BUNDLE.START_BUILD_UPLOAD.message,
      null,
    );
  }

  private decodeEnv(env: string): Record<string, string> {
    return JSON.parse(Buffer.from(env, 'base64').toString('utf-8'));
  }
}
