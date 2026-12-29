import { Injectable, Logger } from '@nestjs/common';
import { DataSource, QueryFailedError } from 'typeorm';
import { User } from '../../../entities/User';

interface QueueItem {
  user: User;
  retry: number;
}

@Injectable()
export class CreateUserQueueService {
  private readonly LOGGER = new Logger(CreateUserQueueService.name);
  private readonly itemMap = new Map<string, QueueItem>();
  private readonly maxLength = 5000;
  private readonly delay = 500;
  private readonly maxRetry = 3;
  private canStart: boolean = true;
  constructor(private datasource: DataSource) {}

  public push(user: User) {
    const item = this.itemMap.get(user.deviceId);
    if (!item) {
      this.itemMap.set(user.deviceId, { user, retry: 0 });
    } else {
      item.user.updateAt = user.updateAt;
      item.user.nativeVersionId = user.nativeVersionId;
      item.user.currentBundleId = user.currentBundleId;
    }

    if (!this.canStart) {
      return;
    }

    this.canStart = false;
    this.startInsert();
  }

  private startInsert() {
    setTimeout(async () => {
      const failItems = await this.insertItems(this.takeItems());
      this.holdItems(failItems);

      if (!this.itemMap.size) {
        this.canStart = true;
        return;
      }
      this.startInsert();
    }, this.delay);
  }

  private takeItems() {
    const entries = [...this.itemMap].slice(0, this.maxLength);
    entries.forEach(([deviceId]) => this.itemMap.delete(deviceId));
    return entries.map(([, item]) => item);
  }

  // Giữ lại các user lưu lỗi để thử ở đợt sau, quá số lần thì bỏ
  private holdItems(items: QueueItem[]) {
    let ignoredQuantity = 0;
    for (const item of items) {
      if (item.retry >= this.maxRetry) {
        ignoredQuantity++;
        continue;
      }
      // Máy đã có dữ liệu mới hơn trong hàng đợi thì không ghi đè
      if (!this.itemMap.has(item.user.deviceId)) {
        this.itemMap.set(item.user.deviceId, {
          user: item.user,
          retry: item.retry + 1,
        });
      }
    }

    if (ignoredQuantity) {
      this.LOGGER.error(
        `Ignore ${ignoredQuantity} users, fail after ${this.maxRetry} retries`,
      );
    }
  }

  // Trả về các user lưu lỗi. Một dòng sai làm hỏng cả câu insert nên phải chia
  // đôi để tìm dòng sai, các dòng còn lại vẫn được lưu
  private async insertItems(items: QueueItem[]): Promise<QueueItem[]> {
    try {
      await this.insertUsers(items.map((item) => item.user));
      return [];
    } catch (ex: any) {
      if (items.length === 1 || !this.isDataError(ex)) {
        this.LOGGER.error(
          `Insert user fail, quantity: ${items.length}, message: ${ex.message}`,
        );
        return items;
      }

      const middle = Math.ceil(items.length / 2);
      return [
        ...(await this.insertItems(items.slice(0, middle))),
        ...(await this.insertItems(items.slice(middle))),
      ];
    }
  }

  // Mã 22, 23 là lỗi do dữ liệu của dòng. Lỗi khác như mất kết nối thì chia nhỏ
  // cũng không lưu được
  private isDataError(ex: unknown) {
    if (!(ex instanceof QueryFailedError)) {
      return false;
    }
    const code = (ex.driverError as { code?: string }).code ?? '';
    return code.startsWith('22') || code.startsWith('23');
  }

  private async insertUsers(users: User[]) {
    await this.datasource
      .createQueryBuilder()
      .insert()
      .into(User)
      .values(users)
      .orUpdate(
        ['updateAt', 'nativeVersionId', 'currentBundleId'],
        ['deviceId'],
      )
      .execute();
  }
}
