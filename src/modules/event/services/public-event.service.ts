import { Injectable } from '@nestjs/common';
import { BundleEvent } from '../../bundle/dto/event/bundle-event.dto';
import { PrivateEventService } from './private-event.service';

@Injectable()
export class PublicEventService {
  constructor(private readonly privateEventService: PrivateEventService) {}

  public sendBundleStatus(bundleEvent: BundleEvent) {
    this.privateEventService.sendBundleStatus(bundleEvent);
  }

  public sendResetStatus() {
    this.privateEventService.sendResetStatus();
  }
}
