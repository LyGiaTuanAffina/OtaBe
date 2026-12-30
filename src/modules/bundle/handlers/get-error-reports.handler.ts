import { Injectable } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { RESPONSE } from '../../../common/constants/response.constant';
import { RestResponse } from '../../../common/rest-response';
import { Bundle } from '../../../entities/Bundle';
import { BundleErrorReport } from '../../../entities/BundleErrorReport';
import { NativeVersion } from '../../../entities/NativeVersion';
import { BaseGetResponse } from '../dto/base/base-get-response.dto';
import { DetailErrorReport } from '../dto/error-report/detail-error-report.dto';
import { GetErrorReportsRequest } from '../dto/error-report/get-error-reports-request.dto';

@Injectable()
export class GetErrorReportsHandler {
  constructor(private readonly dataSource: DataSource) {}

  public async handle(getErrorReportsRequest: GetErrorReportsRequest) {
    // Lỗi mới nhất lên đầu
    const queryBuilder = this.dataSource.manager
      .createQueryBuilder(BundleErrorReport, 'errorReport')
      .orderBy('errorReport.id', 'DESC')
      .skip(Number(getErrorReportsRequest.getFrom() ?? 0))
      .take(Number(getErrorReportsRequest.getQuanity() ?? 10));

    const version = getErrorReportsRequest.getVersion();
    if (version) {
      queryBuilder
        .innerJoin(Bundle, 'bundle', 'bundle.id = errorReport.bundleId')
        .andWhere('bundle.version LIKE :version', { version: `%${version}%` });
    }

    const deviceId = getErrorReportsRequest.getDeviceId();
    if (deviceId) {
      queryBuilder.andWhere('errorReport.deviceId LIKE :deviceId', {
        deviceId: `%${deviceId}%`,
      });
    }

    const [errorReports, quanity] = await queryBuilder.getManyAndCount();

    return new RestResponse(
      RESPONSE.COMMON.SUCCESS.code,
      RESPONSE.COMMON.SUCCESS.message,
      new BaseGetResponse(await this.addVersions(errorReports), quanity),
    );
  }

  // Gắn thêm tên version để client không phải tra theo id
  private async addVersions(
    errorReports: BundleErrorReport[],
  ): Promise<DetailErrorReport[]> {
    const bundles = await this.dataSource.manager.find(Bundle, {
      select: { id: true, version: true, platform: true, nativeVersionId: true },
      where: {
        id: In([...new Set(errorReports.map(({ bundleId }) => bundleId))]),
      },
    });
    const nativeVersions = await this.dataSource.manager.find(NativeVersion, {
      select: { id: true, version: true },
      where: { id: In(bundles.map((bundle) => bundle.nativeVersionId)) },
    });

    const bundleMap = new Map(bundles.map((bundle) => [bundle.id, bundle]));
    const nativeVersionMap = new Map(
      nativeVersions.map(({ id, version }) => [id, version]),
    );

    return errorReports.map((errorReport) => {
      const bundle = bundleMap.get(errorReport.bundleId);
      return {
        ...errorReport,
        bundleVersion: bundle?.version ?? null,
        platform: bundle?.platform ?? null,
        nativeVersionId: bundle?.nativeVersionId ?? null,
        nativeVersion:
          nativeVersionMap.get(bundle?.nativeVersionId ?? '') ?? null,
      };
    });
  }
}
