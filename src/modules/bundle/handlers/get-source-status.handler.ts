import { Injectable } from '@nestjs/common';
import { RESPONSE } from '../../../common/constants/response.constant';
import { RestResponse } from '../../../common/rest-response';
import { BundleStatusManager } from '../bundle-status-manager';

@Injectable()
export class GetSourceStatusHandler {
  constructor(private readonly bundleStatusManager: BundleStatusManager) {}

  public handle(): RestResponse<String | null> {
    const { code, message } =
      RESPONSE.SOURCE_STATUS[this.bundleStatusManager.getStatus()];
    return new RestResponse(code, message, null);
  }
}
