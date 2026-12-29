import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Bundle } from '../../../entities/Bundle';
import { BundleFailHistory } from '../../../entities/BundleFailHistory';
import { BundleLink } from '../../../entities/BundleLink';
import { PublicEventService } from '../../event/services/public-event.service';
import { BundleStatusManager } from '../bundle-status-manager';
import { BundleEvent } from '../dto/event/bundle-event.dto';

@Injectable()
export class BundleBuildSupportService {
  private readonly logger = new Logger(BundleBuildSupportService.name);

  constructor(
    private readonly bundleStatusManager: BundleStatusManager,
    private readonly dataSource: DataSource,
    private readonly publicEventService: PublicEventService,
  ) {}

  public log(message: string) {
    const bundleEvent = new BundleEvent(
      this.bundleStatusManager.getStatus(),
      message,
    );
    this.bundleStatusManager.addBundleEvent(bundleEvent);
    this.publicEventService.sendBundleStatus(bundleEvent);
  }

  public async insertBundleFailHistory(reason: string) {
    try {
      const bundleFailHistory = new BundleFailHistory();

      bundleFailHistory.reason = reason;
      bundleFailHistory.createdAt = new Date();
      bundleFailHistory.bundleStatus = this.bundleStatusManager.getStatus();
      bundleFailHistory.branch =
        this.bundleStatusManager.currentSourceInfo.branch;
      bundleFailHistory.nativeVersionId =
        this.bundleStatusManager.currentSourceInfo.nativeVersionId;
      bundleFailHistory.commit =
        this.bundleStatusManager.currentSourceInfo.commit;
      bundleFailHistory.bundleVersion =
        this.bundleStatusManager.currentSourceInfo.bundleVersion;
      bundleFailHistory.platform =
        this.bundleStatusManager.currentSourceInfo.platform;

      await this.dataSource.manager.save(BundleFailHistory, bundleFailHistory);
    } catch (e: any) {
      this.logger.error(`Create bundle fail history ${e.message}`);
    }
  }

  public async createBundle(cloudIds: string[], version: string) {
    this.logger.log(`Start insert bundle record to db`);

    const bundle = new Bundle();
    bundle.version = version;
    bundle.branch = this.bundleStatusManager.currentSourceInfo.branch;
    bundle.commit = this.bundleStatusManager.currentSourceInfo.commit;
    bundle.nativeVersionId =
      this.bundleStatusManager.currentSourceInfo.nativeVersionId;
    bundle.createdAt = new Date();
    bundle.platform = this.bundleStatusManager.currentSourceInfo.platform;

    const bundleLinks: BundleLink[] = [];
    for (const cloudId of cloudIds) {
      const bundleLink = new BundleLink();
      bundleLink.createdAt = new Date();
      bundleLink.cloudId = cloudId;
      bundleLinks.push(bundleLink);
    }

    await this.dataSource.transaction(async (manager) => {
      const newBundle = await manager.save(Bundle, bundle);
      let order = 1;
      for (const bundleLink of bundleLinks) {
        bundleLink.bundleId = newBundle.id;
        bundleLink.index = `${order}`;
        order++;
        await manager.save(BundleLink, bundleLink);
      }
    });
  }
}
