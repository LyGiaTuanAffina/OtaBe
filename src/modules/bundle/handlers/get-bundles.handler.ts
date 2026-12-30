import { Injectable } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { RESPONSE } from '../../../common/constants/response.constant';
import { RestResponse } from '../../../common/rest-response';
import { Bundle } from '../../../entities/Bundle';
import { BundleLink } from '../../../entities/BundleLink';
import { TargetBundle } from '../../../entities/TargetBundle';
import { BaseGetResponse } from '../dto/base/base-get-response.dto';
import { DetailBundle } from '../dto/bundle/detail-bundle.dto';
import { GetBundlesRequest } from '../dto/bundle/get-bundles-request.dto';

@Injectable()
export class GetBundlesHandler {
  constructor(private readonly dataSource: DataSource) {}

  public async handle(getBundlesRequest: GetBundlesRequest) {
    const from = Number(getBundlesRequest.getFrom() ?? 0);
    const quanity = Number(getBundlesRequest.getQuanity() ?? 10);

    const queryBuilder = this.dataSource.manager
      .createQueryBuilder(Bundle, 'bundle')
      .leftJoinAndMapMany(
        'bundle.bundleLinks',
        BundleLink,
        'bundleLink',
        'bundleLink.bundleId = bundle.id',
      )
      .orderBy('bundle.id', 'DESC')
      .skip(from)
      .take(quanity);

    const version = getBundlesRequest.getVersion();
    if (version) {
      queryBuilder.andWhere('bundle.version LIKE :version', {
        version: `%${version}%`,
      });
    }

    const nativeVersionId = getBundlesRequest.getNativeVersionId();
    if (nativeVersionId) {
      queryBuilder.andWhere('bundle.nativeVersionId = :nativeVersionId', {
        nativeVersionId,
      });
    }

    const platform = getBundlesRequest.getPlatform();
    if (platform) {
      queryBuilder.andWhere('bundle.platform = :platform', { platform });
    }

    const [bundles, bundleQuanity] = await queryBuilder.getManyAndCount();
    const targetBundles = await this.dataSource.manager.findBy(TargetBundle, {
      bundleId: In(bundles.map((bundle) => bundle.id)),
    });
    const targetBundleIds = new Set(
      targetBundles.map((targetBundle) => targetBundle.bundleId),
    );
    const detailBundles = bundles as DetailBundle[];
    for (const bundle of detailBundles) {
      bundle.isTarget = targetBundleIds.has(bundle.id);
    }

    const baseGetResponse = new BaseGetResponse(
      detailBundles,
      bundleQuanity,
    );
    return new RestResponse(
      RESPONSE.COMMON.SUCCESS.code,
      RESPONSE.COMMON.SUCCESS.message,
      baseGetResponse,
    );
  }
}
