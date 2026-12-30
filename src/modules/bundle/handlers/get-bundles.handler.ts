import { Injectable } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { RESPONSE } from '../../../common/constants/response.constant';
import { RestResponse } from '../../../common/rest-response';
import { App } from '../../../entities/App';
import { Bundle } from '../../../entities/Bundle';
import { BundleLink } from '../../../entities/BundleLink';
import { NativeVersion } from '../../../entities/NativeVersion';
import { Rollback } from '../../../entities/Rollback';
import { TargetBundle } from '../../../entities/TargetBundle';
import { BaseGetResponse } from '../dto/base/base-get-response.dto';
import { DetailBundle } from '../dto/bundle/detail-bundle.dto';
import { GetBundlesRequest } from '../dto/bundle/get-bundles-request.dto';

// Bundle kèm các bảng được join trong câu truy vấn
type JoinedBundle = Bundle & {
  bundleLinks: BundleLink[];
  nativeVersionDetail: Pick<NativeVersion, 'id' | 'version'> | null;
  app: Pick<App, 'id' | 'name'> | null;
};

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
      .leftJoinAndMapOne(
        'bundle.nativeVersionDetail',
        NativeVersion,
        'nativeVersion',
        'nativeVersion.id = bundle.nativeVersionId',
      )
      .leftJoinAndMapOne(
        'bundle.app',
        App,
        'app',
        'app.id = nativeVersion.appId',
      )
      // Chọn từng cột để không lấy password của native version
      .select([
        'bundle',
        'bundleLink',
        'nativeVersion.id',
        'nativeVersion.version',
        'app.id',
        'app.name',
      ])
      .orderBy('bundle.id', 'DESC')
      .skip(from)
      .take(quanity);

    const version = getBundlesRequest.getVersion();
    if (version) {
      queryBuilder.andWhere('bundle.version LIKE :version', {
        version: `%${version}%`,
      });
    }

    const appId = getBundlesRequest.getAppId();
    if (appId) {
      queryBuilder.andWhere('nativeVersion.appId = :appId', { appId });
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

    const rollbacks = await this.dataSource.manager.findBy(Rollback, {
      currentBundleId: In(bundles.map((bundle) => bundle.id)),
    });
    const rollbackBundles = await this.dataSource.manager.findBy(Bundle, {
      id: In(rollbacks.map((rollback) => rollback.targetBundleId)),
    });
    const rollbackBundleById = new Map(
      rollbackBundles.map(({ id, version }) => [id, { id, version }]),
    );
    const rollbackByBundleId = new Map(
      rollbacks.map((rollback) => [
        rollback.currentBundleId,
        rollbackBundleById.get(rollback.targetBundleId) ?? null,
      ]),
    );

    const detailBundles = (bundles as JoinedBundle[]).map(
      ({ nativeVersionDetail, app, ...bundle }): DetailBundle => ({
        ...bundle,
        nativeVersion: nativeVersionDetail?.version ?? null,
        appName: app?.name ?? null,
        isTarget: targetBundleIds.has(bundle.id),
        rollbackBundle: rollbackByBundleId.get(bundle.id) ?? null,
      }),
    );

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
