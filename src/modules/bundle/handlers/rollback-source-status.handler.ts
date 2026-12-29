import { Injectable, Logger } from '@nestjs/common';
import { RESPONSE } from '../../../common/constants/response.constant';
import { RestResponse } from '../../../common/rest-response';
import { PublicEventService } from '../../event/services/public-event.service';
import { BundleStatusManager } from '../bundle-status-manager';
import { BundleBuildSupportService } from '../services/bundle-build-support.service';

@Injectable()
export class RollbackSourceStatusHandler {
  private readonly logger = new Logger(RollbackSourceStatusHandler.name);

  constructor(
    private readonly bundleStatusManager: BundleStatusManager,
    private readonly publicEventService: PublicEventService,
    private readonly bundleBuildSupportService: BundleBuildSupportService,
  ) {}

  public handle(isReset: boolean) {
    if (isReset) {
      this.logger.log('Start reset');
      this.bundleStatusManager.resetStatus();
      this.publicEventService.sendResetStatus();
      const restResponse = new RestResponse(
        RESPONSE.BUNDLE.RESET_SUCCESS.code,
        RESPONSE.BUNDLE.RESET_SUCCESS.message,
        null,
      );
      return restResponse;
    }
    this.logger.log('Start rollback');
    this.bundleStatusManager.rollbackStatus();
    this.bundleBuildSupportService.log('Rollback success');
    const restResponse = new RestResponse(
      RESPONSE.BUNDLE.ROLLBACK_SUCCESS.code,
      RESPONSE.BUNDLE.ROLLBACK_SUCCESS.message,
      null,
    );
    return restResponse;
  }
}
