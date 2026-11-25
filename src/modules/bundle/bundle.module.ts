import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from '../../common/modules/common.module';
import { App } from '../../entities/App';
import { Bundle } from '../../entities/Bundle';
import { BundleFailHistory } from '../../entities/BundleFailHistory';
import { BundleLink } from '../../entities/BundleLink';
import { NativeVersion } from '../../entities/NativeVersion';
import { TargetBundle } from '../../entities/TargetBundle';
import { User } from '../../entities/User';
import { BundleLocalSourceService } from './services/bundle-local-source.service';
import { BundleStatusManager } from './bundle-status-manager';
import { BundleController } from './bundle.controller';
import { BundleService } from './bundle.service';
import { BundleSourceHostingService } from './services/bundle-source-hosting.service';
import { AuthModule } from '../auth/auth.module';
import { EventModule } from '../event/event.module';

@Module({
  imports: [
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
    EventModule,
  ],
  controllers: [BundleController],
  providers: [
    BundleService,
    BundleSourceHostingService,
    BundleLocalSourceService,
    BundleStatusManager,
  ],
})
export class BundleModule {}
