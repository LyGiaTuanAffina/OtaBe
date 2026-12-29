import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RESPONSE } from '../../../common/constants/response.constant';
import { AppException } from '../../../common/exceptions/app-exception';
import { RestResponse } from '../../../common/rest-response';
import { Bundle } from '../../../entities/Bundle';
import { User } from '../../../entities/User';
import { SetUserTargetRequest } from '../dto/bundle/set-user-target-request.dto';
import { SetUserTargetResponse } from '../dto/bundle/set-user-target-response.dto';
import { UserTargetBundleService } from '../services/user-target-bundle.service';

@Injectable()
export class SetUserTargetHandler {
  private readonly logger = new Logger(SetUserTargetHandler.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly userTargetBundleService: UserTargetBundleService,
  ) {}

  public async handle(setUserTargetRequest: SetUserTargetRequest) {
    const user = await this.dataSource.manager.findOneBy(User, {
      deviceId: setUserTargetRequest.getDeviceId(),
    });
    if (!user) {
      throw new AppException('User is not found', 1, 400);
    }

    const bundle = await this.dataSource.manager.findOneBy(Bundle, {
      id: setUserTargetRequest.getBundleId(),
    });
    if (!bundle) {
      throw new AppException('Bundle is not found', 2, 400);
    }

    if (bundle.nativeVersionId !== user.nativeVersionId) {
      throw new AppException(
        'Bundle is not belong to native version of user',
        3,
        400,
      );
    }

    await this.userTargetBundleService.updateUserTargetBundles(
      [user.id],
      bundle,
    );
    this.logger.log(
      `Set target bundle, userId: ${user.id}, bundleId: ${bundle.id}`,
    );

    return new RestResponse(
      RESPONSE.BUNDLE.USER_TARGET_SET.code,
      RESPONSE.BUNDLE.USER_TARGET_SET.message,
      new SetUserTargetResponse(user.deviceId, bundle.id, bundle.platform),
    );
  }
}
