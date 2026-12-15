import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from '../../common/modules/common.module';
import { App } from '../../entities/App';
import { Bundle } from '../../entities/Bundle';
import { BundleFailHistory } from '../../entities/BundleFailHistory';
import { BundleLink } from '../../entities/BundleLink';
import { NativeVersion } from '../../entities/NativeVersion';
import { TargetBundle } from '../../entities/TargetBundle';
import { User } from '../../entities/User';
import { AuthModule } from '../auth/auth.module';
import { EventModule } from '../event/event.module';
import { BundleStatusManager } from './bundle-status-manager';
import { BundleController } from './bundle.controller';
import { BundleService } from './bundle.service';
import { BundleLocalSourceService } from './services/bundle-local-source.service';
import { BundleSourceHostingService } from './services/bundle-source-hosting.service';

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
      User,
    ]),
    CommonModule,
    AuthModule,
  ],
  controllers: [BundleController],
  providers: [
    BundleService,
    BundleSourceHostingService,
    BundleLocalSourceService,
    BundleStatusManager,
  ],
  exports: [BundleStatusManager],
})
export class BundleModule {}
