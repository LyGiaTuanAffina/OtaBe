import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { User } from '../../../entities/User';

@Injectable()
export class CreateUserQueueService {
  private readonly LOGGER = new Logger(CreateUserQueueService.name);
  private readonly userMap = new Map<string, User>();
  private users: User[] = [];
  private readonly maxLength = 5000;
  private canStart: boolean = true;
  constructor(private datasource: DataSource) {}

  private async insertUsers() {
    try {
      const currentUsers = this.users.slice(0, this.maxLength);
      await this.datasource
        .createQueryBuilder()
        .insert()
        .into(User)
        .values(currentUsers)
        .orUpdate(
          ['updateAt', 'nativeVersionId', 'currentBundleId'],
          ['deviceId'],
        )
        .execute();
      this.users = this.users.slice(this.maxLength);
    } catch (ex: any) {
      this.LOGGER.log(`Insert user fail: message${ex.message}`);
    }
  }

  private async startInsert() {
    if (!this.users.length) {
      this.users = [...this.userMap.values()];
      this.userMap.clear();
      if (!this.users.length) {
        this.canStart = true;
        return;
      }
    }

    setTimeout(async () => {
      await this.insertUsers();
      await this.startInsert();
    });
  }

  public push(user: User) {
    const _user = this.userMap.get(user.deviceId);
    if (!_user) {
      this.userMap.set(user.deviceId, user);
    } else {
      _user.updateAt = user.updateAt;
      _user.nativeVersionId = user.nativeVersionId;
      _user.currentBundleId = user.currentBundleId;
      _user.bundleId = user.bundleId;
    }

    if (!this.canStart) {
      return;
    }

    this.canStart = false;
    this.startInsert();
  }
}
