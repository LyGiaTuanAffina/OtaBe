import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DataSource, In, IsNull, Not } from 'typeorm';
import { Platform } from '../../../common/enum/platform.enum';
import { CacheService } from '../../../common/modules/cache/cache.service';
import { Bundle } from '../../../entities/Bundle';
import { User } from '../../../entities/User';
import { BUNDLE_CACHE_KEY } from '../constants/bundle-cache-key.constant';

type UserTargetBundle = Pick<Bundle, 'id' | 'nativeVersionId' | 'platform'>;

// Cache cho biết máy nào có targetBundleId riêng, không có trong cache nghĩa là
// máy dùng target chung. Mọi thay đổi User.targetBundleId phải đi qua service này
// để cache khớp với db
@Injectable()
export class UserTargetBundleService implements OnModuleInit {
  private readonly logger = new Logger(UserTargetBundleService.name);

  private pendingUpdate: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly dataSource: DataSource,
    private readonly cacheService: CacheService,
  ) {}

  // Nạp lại từ db khi khởi động, nếu không các máy đã rollback sẽ nhận lại
  // bundle lỗi sau khi restart
  public async onModuleInit() {
    const rows = await this.dataSource.manager
      .createQueryBuilder(User, 'user')
      .innerJoin(Bundle, 'bundle', 'bundle.id = user.targetBundleId')
      .select('user.deviceId', 'deviceId')
      .addSelect('bundle.id', 'id')
      .addSelect('bundle.nativeVersionId', 'nativeVersionId')
      .addSelect('bundle.platform', 'platform')
      .getRawMany<UserTargetBundle & { deviceId: string }>();

    for (const { deviceId, ...bundle } of rows) {
      await this.setUserTargetBundle(deviceId, bundle);
    }
    this.logger.log(`Load ${rows.length} users having target bundle`);
  }

  // Chạy lần lượt từng thay đổi, nếu không cache có thể được ghi sau khi db đã
  // bị thay đổi khác xóa
  private runInOrder<T>(update: () => Promise<T>): Promise<T> {
    const result = this.pendingUpdate.then(update);
    this.pendingUpdate = result.catch(() => {});
    return result;
  }

  // Truyền oldTargetBundleId thì chỉ đổi những user vẫn đang giữ giá trị đó,
  // không truyền thì luôn đổi. Trả về số user đã đổi
  public updateUserTargetBundles(
    userIds: string[],
    newTargetBundle: UserTargetBundle,
    oldTargetBundleId?: string | null,
  ): Promise<number> {
    return this.runInOrder(async () => {
      const result = await this.dataSource.manager
        .createQueryBuilder()
        .update(User)
        .set({ targetBundleId: newTargetBundle.id, updateAt: new Date() })
        .where({
          id: In(userIds),
          ...(oldTargetBundleId !== undefined && {
            targetBundleId: oldTargetBundleId ?? IsNull(),
          }),
        })
        .returning(['deviceId'])
        .execute();

      const updatedUsers = result.raw as Pick<User, 'deviceId'>[];
      for (const { deviceId } of updatedUsers) {
        await this.setUserTargetBundle(deviceId, newTargetBundle);
      }
      return updatedUsers.length;
    });
  }

  // Đưa tất cả các máy về target chung, trả về số máy đã xóa
  public clearAllUserTargetBundles(): Promise<number> {
    return this.runInOrder(async () => {
      const result = await this.dataSource.manager.update(
        User,
        { targetBundleId: Not(IsNull()) },
        { targetBundleId: null, updateAt: new Date() },
      );
      await this.cacheService.deleteByPrefix(
        BUNDLE_CACHE_KEY.USER_TARGET_BUNDLE_PREFIX,
      );
      return result.affected ?? 0;
    });
  }

  private async setUserTargetBundle(
    deviceId: string,
    bundle: UserTargetBundle,
  ) {
    const userTargetBundle: UserTargetBundle = {
      id: bundle.id,
      nativeVersionId: bundle.nativeVersionId,
      platform: bundle.platform,
    };
    await this.cacheService.set(
      BUNDLE_CACHE_KEY.USER_TARGET_BUNDLE_KEY(deviceId),
      userTargetBundle,
    );
  }

  // Bundle được chọn riêng cho máy, null nghĩa là máy dùng target chung
  public async getUserTargetBundleId(
    deviceId: string,
    nativeVersionId: string,
    platform: Platform,
  ): Promise<string | null> {
    const bundle = await this.cacheService.get<UserTargetBundle>(
      BUNDLE_CACHE_KEY.USER_TARGET_BUNDLE_KEY(deviceId),
    );

    // Bỏ qua nếu bundle thuộc native version hoặc platform khác
    return bundle?.nativeVersionId === nativeVersionId &&
      bundle.platform === platform
      ? bundle.id
      : null;
  }
}
