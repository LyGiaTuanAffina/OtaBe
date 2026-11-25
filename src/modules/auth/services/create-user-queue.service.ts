import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { User } from '../../../entities/User';

@Injectable()
export class CreateUserQueueService {
  private users: User[] = [];
  private readonly maxLength = 10000;
  private timeoutId?: NodeJS.Timeout;
  private canStartTimeout: boolean = true;
  constructor(private datasource: DataSource) {}

  private async insertUsers() {
    const currentUsers = this.users.slice(0, this.maxLength);
    await this.datasource
      .createQueryBuilder()
      .insert()
      .into(User)
      .values(currentUsers)
      .orUpdate(['updatedAt'], ['deviceId']);
    this.users = this.users.slice(this.maxLength);
  }

  private timeoutInsert() {
    if (!this.canStartTimeout) {
      return;
    }
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
    }
    this.timeoutId = setTimeout(async () => {
      this.canStartTimeout = false;
      await this.insertUsers();
      this.canStartTimeout = true;
      if (this.users.length) {
        this.timeoutInsert();
      }
    }, 3000);
  }

  public push(user: User) {
    this.users.push(user);
    this.timeoutInsert();
  }
}
