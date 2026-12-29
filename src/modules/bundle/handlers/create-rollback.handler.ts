import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RESPONSE } from '../../../common/constants/response.constant';
import { AppException } from '../../../common/exceptions/app-exception';
import { RestResponse } from '../../../common/rest-response';
import { Bundle } from '../../../entities/Bundle';
import { Rollback } from '../../../entities/Rollback';
import { CreateRollbackRequest } from '../dto/bundle/create-rollback-request.dto';

@Injectable()
export class CreateRollbackHandler {
  private readonly logger = new Logger(CreateRollbackHandler.name);

  constructor(private readonly dataSource: DataSource) {}

  public async handle(createRollbackRequest: CreateRollbackRequest) {
    const currentBundleId = createRollbackRequest.getCurrentBundleId();
    const targetBundleId = createRollbackRequest.getTargetBundleId();

    this.logger.log(
      `Start create rollback, currentBundleId: ${currentBundleId}, targetBundleId: ${targetBundleId}`,
    );

    const currentBundle = await this.dataSource.manager.findOneBy(Bundle, {
      id: currentBundleId,
    });

    if (!currentBundle) {
      throw new AppException('Current bundle is not found', 1, 400);
    }

    const targetBundle = await this.dataSource.manager.findOneBy(Bundle, {
      id: targetBundleId,
    });

    if (!targetBundle) {
      throw new AppException('Target bundle is not found', 2, 400);
    }

    if (currentBundle.id === targetBundle.id) {
      throw new AppException(
        'Current bundle and target bundle must be different',
        3,
        400,
      );
    }

    if (
      currentBundle.nativeVersionId !== targetBundle.nativeVersionId ||
      currentBundle.platform !== targetBundle.platform
    ) {
      throw new AppException(
        'Current bundle and target bundle must have the same native version and platform',
        4,
        400,
      );
    }

    // Mỗi currentBundleId chỉ có 1 dòng, để db tự chọn insert hay update
    // nên nhiều request cùng lúc không tạo dòng trùng
    const now = new Date();
    const result = await this.dataSource
      .createQueryBuilder()
      .insert()
      .into(Rollback)
      .values({
        currentBundleId: currentBundle.id,
        targetBundleId: targetBundle.id,
        createAt: now,
        updateAt: now,
      })
      .orUpdate(['targetBundleId', 'updateAt'], ['currentBundleId'])
      .returning('*')
      .execute();
    const rollback = result.raw[0] as Rollback;

    return new RestResponse(
      RESPONSE.BUNDLE.ROLLBACK_CREATED.code,
      RESPONSE.BUNDLE.ROLLBACK_CREATED.message,
      rollback,
    );
  }
}
