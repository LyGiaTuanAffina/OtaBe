import { Injectable, Logger } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { Bundle } from '../../../entities/Bundle';
import { Rollback } from '../../../entities/Rollback';
import { User } from '../../../entities/User';
import { UserTargetBundleService } from './user-target-bundle.service';

export interface RollbackUserItem {
  deviceId: string;
  errorBundleId: string;
}

interface QueueItem extends RollbackUserItem {
  retry: number;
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

  // Tra bảng Rollback rồi cập nhật User.targetBundleId. Trả về các item chưa có
  // user trong db để giữ lại
  private async rollbackUsers(items: QueueItem[]): Promise<QueueItem[]> {
    const manager = this.dataSource.manager;

    const rollbacks = await manager.findBy(Rollback, {
      currentBundleId: In([...new Set(items.map((i) => i.errorBundleId))]),
    });
    const rollbackMap = new Map(
      rollbacks.map((rollback) => [
        rollback.currentBundleId,
        rollback.targetBundleId,
      ]),
    );

    // Bundle lỗi chưa có rollback thì bỏ qua
    const rollbackItems = items.filter((i) => rollbackMap.has(i.errorBundleId));
    if (!rollbackItems.length) {
      return [];
    }

    const users = await manager.find(User, {
      select: { id: true, deviceId: true },
      where: {
        deviceId: In([...new Set(rollbackItems.map((i) => i.deviceId))]),
      },
    });
    const userIdMap = new Map(users.map((user) => [user.deviceId, user.id]));

    // Một máy báo nhiều bundle trong cùng đợt thì lấy báo lỗi sau cùng
    const targetMap = new Map<string, string>();
    const missingItems: QueueItem[] = [];
    for (const item of rollbackItems) {
      const userId = userIdMap.get(item.deviceId);
      if (userId) {
        targetMap.set(userId, rollbackMap.get(item.errorBundleId)!);
      } else {
        missingItems.push(item);
      }
    }

    // Các máy về cùng một bundle thì cập nhật chung một lần
    const bundles = await manager.findBy(Bundle, {
      id: In([...new Set(targetMap.values())]),
    });
    for (const bundle of bundles) {
      const userIds = [...targetMap.keys()].filter(
        (userId) => targetMap.get(userId) === bundle.id,
      );
      const quantity =
        await this.userTargetBundleService.updateUserTargetBundles(
          userIds,
          bundle,
        );
      this.logger.log(`Rollback ${quantity} users to bundle ${bundle.id}`);
    }

    return missingItems;
  }
}
