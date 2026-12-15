import { forwardRef, Module } from '@nestjs/common';
import { EventGateway } from './event.gateway';
import { PrivateEventService } from './services/private-event.service';
import { PublicEventService } from './services/public-event.service';
import { AuthModule } from '../auth/auth.module';
import { BundleModule } from '../bundle/bundle.module';

@Module({
  imports: [forwardRef(() => BundleModule), AuthModule],
  providers: [EventGateway, PrivateEventService, PublicEventService],
  exports: [PublicEventService],
})
export class EventModule {}
