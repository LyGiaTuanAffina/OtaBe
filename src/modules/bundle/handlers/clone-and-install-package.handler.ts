import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RESPONSE } from '../../../common/constants/response.constant';
import { AppException } from '../../../common/exceptions/app-exception';
import { RestResponse } from '../../../common/rest-response';
import { App } from '../../../entities/App';
import { NativeVersion } from '../../../entities/NativeVersion';
import { BundleStatusManager } from '../bundle-status-manager';
import { CloneInstallPackageRequest } from '../dto/bundle/clone-install-package-request.dto';
import { BundleBuildSupportService } from '../services/bundle-build-support.service';
import { BundleLocalSourceService } from '../services/bundle-local-source.service';
import { BundleSourceHostingService } from '../services/bundle-source-hosting.service';

@Injectable()
export class CloneAndInstallPackageHandler {
  private readonly logger = new Logger(CloneAndInstallPackageHandler.name);

  constructor(
    private readonly bundleStatusManager: BundleStatusManager,
    private readonly bundleSourceHostingService: BundleSourceHostingService,
    private readonly bundleLocalSourceService: BundleLocalSourceService,
    private readonly dataSource: DataSource,
    private readonly bundleBuildSupportService: BundleBuildSupportService,
  ) {}

  public async handle(
    cloneInstallPackageRequest: CloneInstallPackageRequest,
  ): Promise<RestResponse<null>> {
    if (
      this.bundleStatusManager.getStatus() !==
      BundleStatusManager.Status.AVAILABLE
    ) {
      throw new AppException('Cannot clone and install package', 2, 400);
    }

    this.bundleStatusManager.goNextStatus();
    this.bundleBuildSupportService.log('Validate data');
    setTimeout(async () => {
      try {
        const sourceInfo = this.bundleStatusManager.currentSourceInfo;
        sourceInfo.branch = cloneInstallPackageRequest.getBranch();
        sourceInfo.commit = '';
        sourceInfo.nativeVersionId =
          cloneInstallPackageRequest.getNativeVersionId();
        sourceInfo.bundleVersion =
          cloneInstallPackageRequest.getBundleVersion();
        sourceInfo.platform = cloneInstallPackageRequest.getPlatform();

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
          this.bundleBuildSupportService.log(data);
        });

        sourceInfo.commit = await this.bundleSourceHostingService.cloneSource(
          app.repoLink,
          cloneInstallPackageRequest.getBranch(),
          (data) => {
            this.bundleBuildSupportService.log(data);
          },
        );

        await this.bundleLocalSourceService.installSourceModules((data) => {
          this.bundleBuildSupportService.log(data);
        });

        this.bundleStatusManager.goNextStatus();
        this.bundleBuildSupportService.log('Install success');

        this.logger.log('Finish clone and install package');
      } catch (e: any) {
        this.logger.error(
          `Fail clone and install, Message: ${e.message}, ${this.bundleStatusManager.getStatus()}`,
        );
        this.bundleStatusManager.markFail();
        this.bundleBuildSupportService.log(e.message);
        await this.bundleBuildSupportService.insertBundleFailHistory(e.message);
      }
    });

    return new RestResponse(
      RESPONSE.BUNDLE.START_CLONE_INSTALL.code,
      RESPONSE.BUNDLE.START_CLONE_INSTALL.message,
      null,
    );
  }
}
