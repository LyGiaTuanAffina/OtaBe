import { Injectable } from '@nestjs/common';
import { RESPONSE } from '../../../common/constants/response.constant';
import { AppException } from '../../../common/exceptions/app-exception';
import { RestResponse } from '../../../common/rest-response';
import { AuthRequest } from '../../auth/guards/interface/auth-request.interface';
import { CreateErrorReportRequest } from '../dto/bundle/create-error-report-request.dto';
import { CreateErrorReportQueueService } from '../services/create-error-report-queue.service';
import { RollbackUserQueueService } from '../services/rollback-user-queue.service';

@Injectable()
export class CreateErrorReportHandler {
  constructor(
    private readonly createErrorReportQueueService: CreateErrorReportQueueService,
    private readonly rollbackUserQueueService: RollbackUserQueueService,
  ) {}

  public handle(
    createErrorReportRequest: CreateErrorReportRequest,
    request: AuthRequest,
  ) {
    const tokenPayload = request.tokenPayload;
    const nativeVersionId = tokenPayload?.getNativeVersionId();
    const platform = tokenPayload?.getPlatform();
    if (!tokenPayload || !nativeVersionId || !platform) {
      throw new AppException('Token is incorrect', 401, 401);
    }

    // Postgres không lưu được ký tự null, để lại sẽ làm hỏng cả đợt insert
    const deviceId = tokenPayload.getUsername().replaceAll('\0', '');
    const bundleId = createErrorReportRequest.getBundleId();

    this.createErrorReportQueueService.push({
      deviceId,
      nativeVersionId,
      platform,
      bundleId,
      message: createErrorReportRequest.getMessage().replaceAll('\0', ''),
      createAt: new Date(),
    });

    this.rollbackUserQueueService.push({
      deviceId,
      nativeVersionId,
      platform,
      errorBundleId: bundleId,
    });

    return new RestResponse(
      RESPONSE.BUNDLE.ERROR_REPORTED.code,
      RESPONSE.BUNDLE.ERROR_REPORTED.message,
      null,
    );
  }
}
