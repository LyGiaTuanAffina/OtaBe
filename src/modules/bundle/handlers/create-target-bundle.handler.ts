import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import { RESPONSE } from '../../../common/constants/response.constant';
import { Platform } from '../../../common/enum/platform.enum';
import { AppException } from '../../../common/exceptions/app-exception';
import { CacheService } from '../../../common/modules/cache/cache.service';
import { RestResponse } from '../../../common/rest-response';
import { Bundle } from '../../../entities/Bundle';
import { TargetBundle } from '../../../entities/TargetBundle';
import { BUNDLE_CACHE_KEY } from '../constants/bundle-cache-key.constant';
import { CreateTargetBundleRequest } from '../dto/bundle/create-target-bundle-request.dto';

@Injectable()
export class CreateTargetBundleHandler {
  private readonly logger = new Logger(CreateTargetBundleHandler.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly cacheService: CacheService,
  ) {}

  public async handle(createTargetBundleRequest: CreateTargetBundleRequest) {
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

    // Mỗi cặp nativeVersionId + platform chỉ có 1 dòng, để db tự chọn insert
    // hay update nên nhiều request cùng lúc không bị lỗi trùng
    const now = new Date();
    const result = await this.dataSource
      .createQueryBuilder()
      .insert()
      .into(TargetBundle)
      .values({
        nativeVersionId: nativeVerionId,
        platform,
        bundleId,
        createdAt: now,
        updatedAt: now,
      })
      .orUpdate(['bundleId', 'updatedAt'], ['nativeVersionId', 'platform'])
      .returning('*')
      .execute();
    const targetBundle = result.raw[0] as TargetBundle;

    // Phải đổi version trước khi xóa cache, để request đang đọc db không ghi lại
    // target cũ sau khi cache đã xóa
    await this.cacheService.set(
      BUNDLE_CACHE_KEY.TARGET_VERSION_KEY(nativeVerionId, platform),
      randomUUID(),
    );
    const bundleIdKey = BUNDLE_CACHE_KEY.GET_BUNDLE_ID_KEY(
      nativeVerionId,
      platform,
    );
    await this.cacheService.delete(bundleIdKey);

    return new RestResponse(
      RESPONSE.BUNDLE.TARGET_CREATED.code,
      RESPONSE.BUNDLE.TARGET_CREATED.message,
      targetBundle,
    );
  }
}
