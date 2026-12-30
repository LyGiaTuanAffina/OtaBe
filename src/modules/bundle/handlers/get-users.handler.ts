import { Injectable } from '@nestjs/common';
import { DataSource, FindOptionsWhere, In, Like } from 'typeorm';
import { RESPONSE } from '../../../common/constants/response.constant';
import { RestResponse } from '../../../common/rest-response';
import { Bundle } from '../../../entities/Bundle';
import { NativeVersion } from '../../../entities/NativeVersion';
import { User } from '../../../entities/User';
import { BaseGetResponse } from '../dto/base/base-get-response.dto';
import { DetailUser } from '../dto/user/detail-user.dto';
import { GetUsersRequest } from '../dto/user/get-users-request.dto';

@Injectable()
export class GetUsersHandler {
  constructor(private readonly dataSource: DataSource) {}

  public async handle(getUsersRequest: GetUsersRequest) {
    const where: FindOptionsWhere<User> = {};
    const deviceId = getUsersRequest.getDeviceId();
    if (deviceId) {
      where.deviceId = Like(`%${deviceId}%`);
    }

    // Máy hoạt động gần nhất lên đầu
    const [users, userQuanity] = await this.dataSource.manager.findAndCount(
      User,
      {
        where,
        order: { updateAt: 'DESC', id: 'DESC' },
        skip: Number(getUsersRequest.getFrom() ?? 0),
        take: Number(getUsersRequest.getQuanity() ?? 10),
      },
    );

    return new RestResponse(
      RESPONSE.COMMON.SUCCESS.code,
      RESPONSE.COMMON.SUCCESS.message,
      new BaseGetResponse(await this.addVersions(users), userQuanity),
    );
  }

  // Gắn thêm tên version để client không phải tra theo id
  private async addVersions(users: User[]): Promise<DetailUser[]> {
    const bundleIds = users
      .flatMap((user) => [user.currentBundleId, user.targetBundleId])
      .filter((id) => id !== null);

    const [nativeVersions, bundles] = await Promise.all([
      this.dataSource.manager.find(NativeVersion, {
        select: { id: true, version: true },
        where: { id: In(users.map((user) => user.nativeVersionId)) },
      }),
      this.dataSource.manager.find(Bundle, {
        select: { id: true, version: true, platform: true },
        where: { id: In(bundleIds) },
      }),
    ]);

    const nativeVersionMap = new Map(
      nativeVersions.map(({ id, version }) => [id, version]),
    );
    const bundleMap = new Map(bundles.map((bundle) => [bundle.id, bundle]));

    return users.map((user) => ({
      ...user,
      nativeVersion: nativeVersionMap.get(user.nativeVersionId) ?? null,
      platform: bundleMap.get(user.currentBundleId ?? '')?.platform ?? null,
      currentBundleVersion:
        bundleMap.get(user.currentBundleId ?? '')?.version ?? null,
      targetBundleVersion:
        bundleMap.get(user.targetBundleId ?? '')?.version ?? null,
    }));
  }
}
