import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from '../../common/modules/common.module';
import { App } from '../../entities/App';
import { Bundle } from '../../entities/Bundle';
import { BundleErrorReport } from '../../entities/BundleErrorReport';
import { BundleFailHistory } from '../../entities/BundleFailHistory';
import { BundleLink } from '../../entities/BundleLink';
import { NativeVersion } from '../../entities/NativeVersion';
import { Rollback } from '../../entities/Rollback';
import { TargetBundle } from '../../entities/TargetBundle';
import { User } from '../../entities/User';
import { AuthModule } from '../auth/auth.module';
import { EventModule } from '../event/event.module';
import { BundleStatusManager } from './bundle-status-manager';
import { BundleController } from './bundle.controller';
import { BundleService } from './bundle.service';
import { BUNDLE_HANDLERS } from './handlers';
import { BundleBuildSupportService } from './services/bundle-build-support.service';
import { BundleLocalSourceService } from './services/bundle-local-source.service';
import { BundlePaginationService } from './services/bundle-pagination.service';
import { BundleSourceHostingService } from './services/bundle-source-hosting.service';
import { CreateErrorReportQueueService } from './services/create-error-report-queue.service';
import { RollbackUserQueueService } from './services/rollback-user-queue.service';
import { UserTargetBundleService } from './services/user-target-bundle.service';

@Module({
  imports: [
    forwardRef(() => EventModule),
    TypeOrmModule.forFeature([
      App,
      NativeVersion,
      BundleFailHistory,
      Bundle,
      BundleLink,
      TargetBundle,
      Rollback,
      BundleErrorReport,
      User,
    ]),
    CommonModule,
    AuthModule,
  ],
  controllers: [BundleController],
  providers: [
    BundleService,
    ...BUNDLE_HANDLERS,
    BundleBuildSupportService,
    BundlePaginationService,
    CreateErrorReportQueueService,
    RollbackUserQueueService,
    UserTargetBundleService,
    BundleSourceHostingService,
    BundleLocalSourceService,
    BundleStatusManager,
  ],
  exports: [BundleStatusManager],
})
export class BundleModule {}
