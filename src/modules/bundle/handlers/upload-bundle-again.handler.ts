import { Injectable, Logger } from '@nestjs/common';
import { RESPONSE } from '../../../common/constants/response.constant';
import { AppException } from '../../../common/exceptions/app-exception';
import { StorageService } from '../../../common/modules/storage/storage.service';
import { RestResponse } from '../../../common/rest-response';
import { BundleStatusManager } from '../bundle-status-manager';
import { BundleBuildSupportService } from '../services/bundle-build-support.service';

@Injectable()
export class UploadBundleAgainHandler {
  private readonly logger = new Logger(UploadBundleAgainHandler.name);

  constructor(
    private readonly bundleStatusManager: BundleStatusManager,
    private readonly storageService: StorageService,
    private readonly bundleBuildSupportService: BundleBuildSupportService,
  ) {}

  public handle() {
    if (
      this.bundleStatusManager.getStatus() !==
      BundleStatusManager.Status.BUNDLE_SUCCESS
    ) {
      throw new AppException('Can not upload bundle', 1, 400);
    }

    this.bundleStatusManager.goNextStatus();
    this.bundleBuildSupportService.log('Start upload bundle');
    setTimeout(async () => {
      try {
        const platform = this.bundleStatusManager.currentSourceInfo.platform;
        const bundleVersion =
          this.bundleStatusManager.currentSourceInfo.bundleVersion;
        const urls = await this.storageService.uploadFile(platform);
        await this.bundleBuildSupportService.createBundle(urls, bundleVersion);
        this.bundleStatusManager.goNextStatus();
        this.bundleBuildSupportService.log('Upload bundle success');
      } catch (e: any) {
        this.logger.error(`Fail upload bundle again ${e.message}`);
        this.bundleStatusManager.markFail();
        this.bundleBuildSupportService.log(e.message);
        await this.bundleBuildSupportService.insertBundleFailHistory(e.message);
      }
    });
    return new RestResponse(
      RESPONSE.BUNDLE.START_UPLOAD.code,
      RESPONSE.BUNDLE.START_UPLOAD.message,
      null,
    );
  }
}
