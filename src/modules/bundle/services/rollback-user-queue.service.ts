import { Injectable, Logger } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { Platform } from '../../../common/enum/platform.enum';
import { Bundle } from '../../../entities/Bundle';
import { Rollback } from '../../../entities/Rollback';
import { TargetBundle } from '../../../entities/TargetBundle';
import { User } from '../../../entities/User';
import { UserTargetBundleService } from './user-target-bundle.service';

export interface RollbackUserItem {
  deviceId: string;
  nativeVersionId: string;
  platform: Platform;
  errorBundleId: string;
}

interface QueueItem extends RollbackUserItem {
  retry: number;
}

interface UpdateGroup {
  userIds: string[];
  oldTargetBundleId: string | null;
  newTargetBundleId: string;
}

@Injectable()
export class RollbackUserQueueService {
  private readonly logger = new Logger(RollbackUserQueueService.name);
  private readonly maxLength = 5000;
  private readonly delay = 500;
  // Khoảng 5 phút, tránh giữ mãi những máy không bao giờ có trong bảng User
  private readonly maxRetry = 600;
  private readonly itemMap = new Map<string, QueueItem>();
  private canStart: boolean = true;

  constructor(
    private readonly dataSource: DataSource,
    private readonly userTargetBundleService: UserTargetBundleService,
  ) {}

  public push(item: RollbackUserItem) {
    this.addItem({ ...item, retry: 0 });

    if (!this.canStart) {
      return;
    }

    this.canStart = false;
    this.startRollback();
  }

  // Một máy báo cùng một bundle nhiều lần thì chỉ giữ 1 item
  private addItem(item: QueueItem) {
    const key = `${item.errorBundleId}:${item.deviceId}`;
    if (!this.itemMap.has(key)) {
      this.itemMap.set(key, item);
    }
  }

  private takeItems() {
    const entries = [...this.itemMap].slice(0, this.maxLength);
    entries.forEach(([key]) => this.itemMap.delete(key));
    return entries.map(([, item]) => item);
  }

  private startRollback() {
    setTimeout(async () => {
      const items = this.takeItems();
      try {
        this.holdItems(await this.rollbackUsers(items));
      } catch (ex: any) {
        this.logger.error(
          `Rollback users fail, quantity: ${items.length}, message: ${ex.message}`,
        );
        this.holdItems(items);
      }

      if (!this.itemMap.size) {
        this.canStart = true;
        return;
      }
      this.startRollback();
    }, this.delay);
  }

  // Đưa lại vào cuối hàng đợi để thử ở đợt sau
  private holdItems(items: QueueItem[]) {
    let ignoredQuantity = 0;
    for (const item of items) {
      if (item.retry >= this.maxRetry) {
        ignoredQuantity++;
        continue;
      }
      this.addItem({ ...item, retry: item.retry + 1 });
    }

    if (ignoredQuantity) {
      this.logger.warn(`Ignore ${ignoredQuantity} rollbacks, retry too many`);
    }
  }

  // Trả về các item chưa có user trong db để giữ lại
  private async rollbackUsers(items: QueueItem[]): Promise<QueueItem[]> {
    const manager = this.dataSource.manager;
    const users = await manager.find(User, {
      select: { id: true, deviceId: true, targetBundleId: true },
      where: { deviceId: In([...new Set(items.map((i) => i.deviceId))]) },
    });
    const userMap = new Map(users.map((user) => [user.deviceId, user]));
    const foundItems = items.filter((item) => userMap.has(item.deviceId));
    const missingItems = items.filter((item) => !userMap.has(item.deviceId));

    if (!foundItems.length) {
      return missingItems;
    }

    const rollbacks = await manager.findBy(Rollback, {
      currentBundleId: In([...new Set(foundItems.map((i) => i.errorBundleId))]),
    });
    const rollbackMap = new Map(
      rollbacks.map((rollback) => [
        rollback.currentBundleId,
        rollback.targetBundleId,
      ]),
    );

    const targetBundles = await manager.findBy(TargetBundle, {
      nativeVersionId: In([
        ...new Set(foundItems.map((i) => i.nativeVersionId)),
      ]),
    });

    const bundleIds = new Set(rollbackMap.values());
    users.forEach((user) => {
      if (user.targetBundleId) {
        bundleIds.add(user.targetBundleId);
      }
    });
    const bundles = await manager.findBy(Bundle, { id: In([...bundleIds]) });
    const bundleMap = new Map(bundles.map((bundle) => [bundle.id, bundle]));

    // Bundle phải đúng native version và platform của máy
    const getValidBundleId = (
      bundleId: string | null | undefined,
      item: QueueItem,
    ) => {
      const bundle = bundleId ? bundleMap.get(bundleId) : undefined;
      return bundle?.nativeVersionId === item.nativeVersionId &&
        bundle.platform === item.platform
        ? bundle.id
        : null;
    };

    const groupMap = new Map<string, UpdateGroup>();
    for (const item of foundItems) {
      const user = userMap.get(item.deviceId)!;
      const usingBundleId =
        getValidBundleId(user.targetBundleId, item) ??
        targetBundles.find(
          (target) =>
            target.nativeVersionId === item.nativeVersionId &&
            target.platform === item.platform,
        )?.bundleId;

      // Báo lỗi trễ của bundle cũ thì không đổi nữa
      if (usingBundleId !== item.errorBundleId) {
        continue;
      }

      const newTargetBundleId = getValidBundleId(
        rollbackMap.get(item.errorBundleId),
        item,
      );
      if (!newTargetBundleId) {
        this.logger.warn(
          `No bundle to rollback, userId: ${user.id}, bundleId: ${item.errorBundleId}`,
        );
        continue;
      }

      const key = `${user.targetBundleId}:${newTargetBundleId}`;
      const group = groupMap.get(key) ?? {
        userIds: [],
        oldTargetBundleId: user.targetBundleId,
        newTargetBundleId,
      };
      group.userIds.push(user.id);
      groupMap.set(key, group);
    }

    for (const group of groupMap.values()) {
      // Chỉ đổi khi targetBundleId chưa bị nơi khác thay đổi
      const quantity =
        await this.userTargetBundleService.updateUserTargetBundles(
          group.userIds,
          bundleMap.get(group.newTargetBundleId)!,
          group.oldTargetBundleId,
        );
      this.logger.log(
        `Rollback ${quantity} users to bundle ${group.newTargetBundleId}`,
      );
    }

    return missingItems;
  }
}
