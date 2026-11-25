import { Module } from '@nestjs/common';
import { EventGateway } from './event.gateway';
import { PrivateEventService } from './services/private-event.service';
import { PublicEventService } from './services/public-event.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  providers: [EventGateway, PrivateEventService, PublicEventService],
  exports: [PublicEventService],
})
export class EventModule {}
