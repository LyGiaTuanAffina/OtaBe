import { Injectable, Logger } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { Platform } from '../../../common/enum/platform.enum';
import { Bundle } from '../../../entities/Bundle';
import { BundleErrorReport } from '../../../entities/BundleErrorReport';

export interface ErrorReportItem {
  deviceId: string;
  nativeVersionId: string;
  platform: Platform;
  bundleId: string;
  message: string;
  createAt: Date;
}

@Injectable()
export class CreateErrorReportQueueService {
  private readonly logger = new Logger(CreateErrorReportQueueService.name);
  private readonly maxLength = 2000;
  private readonly delay = 500;
  private items: ErrorReportItem[] = [];
  private canStart: boolean = true;

  constructor(private readonly dataSource: DataSource) {}

  public push(item: ErrorReportItem) {
    this.items.push(item);

    if (!this.canStart) {
      return;
    }

    this.canStart = false;
    this.startInsert();
  }

  private startInsert() {
    setTimeout(async () => {
      await this.insertErrorReports();

      if (!this.items.length) {
        this.canStart = true;
        return;
      }
      this.startInsert();
    }, this.delay);
  }

  // Lưu lỗi thì chỉ ghi log và bỏ qua, giống hàng đợi user
  private async insertErrorReports() {
    const currentItems = this.items.slice(0, this.maxLength);
    this.items = this.items.slice(this.maxLength);

    try {
      const items = await this.filterValidItems(currentItems);
      if (!items.length) {
        return;
      }

      await this.dataSource
        .createQueryBuilder()
        .insert()
        .into(BundleErrorReport)
        .values(
          items.map((item) => ({
            deviceId: item.deviceId,
            bundleId: item.bundleId,
            message: item.message,
            createAt: item.createAt,
          })),
        )
        .execute();
    } catch (ex: any) {
      this.logger.error(
        `Insert error reports fail, quantity: ${currentItems.length}, message: ${ex.message}`,
      );
    }
  }

  // Bỏ các báo lỗi có bundle không tồn tại hoặc không thuộc về máy
  private async filterValidItems(items: ErrorReportItem[]) {
    const bundleIds = [...new Set(items.map((item) => item.bundleId))];
    const bundles = await this.dataSource.manager.findBy(Bundle, {
      id: In(bundleIds),
    });
    const bundleMap = new Map(bundles.map((bundle) => [bundle.id, bundle]));

    const validItems = items.filter((item) => {
      const bundle = bundleMap.get(item.bundleId);
      return (
        bundle?.nativeVersionId === item.nativeVersionId &&
        bundle.platform === item.platform
      );
    });

    if (validItems.length < items.length) {
      this.logger.warn(
        `Ignore ${items.length - validItems.length} error reports, bundle is not found`,
      );
    }
    return validItems;
  }
}
