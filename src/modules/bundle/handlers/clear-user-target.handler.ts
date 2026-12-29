import { Injectable, Logger } from '@nestjs/common';
import { RESPONSE } from '../../../common/constants/response.constant';
import { RestResponse } from '../../../common/rest-response';
import { ClearUserTargetResponse } from '../dto/bundle/clear-user-target-response.dto';
import { UserTargetBundleService } from '../services/user-target-bundle.service';

@Injectable()
export class ClearUserTargetHandler {
  private readonly logger = new Logger(ClearUserTargetHandler.name);

  constructor(
    private readonly userTargetBundleService: UserTargetBundleService,
  ) {}

  public async handle() {
    const quantity =
      await this.userTargetBundleService.clearAllUserTargetBundles();
    this.logger.log(`Clear target bundle of ${quantity} users`);

    return new RestResponse(
      RESPONSE.BUNDLE.USER_TARGET_CLEARED.code,
      RESPONSE.BUNDLE.USER_TARGET_CLEARED.message,
      new ClearUserTargetResponse(quantity),
    );
  }
}
