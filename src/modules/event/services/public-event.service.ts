import { Injectable } from '@nestjs/common';
import { PrivateEventService } from './private-event.service';
import { BundleEvent } from '../../bundle/dto/event/bundle-event.dto';
import { Status } from '../../bundle/bundle-status-manager';

@Injectable()
export class PublicEventService {
  constructor(private readonly privateEventService: PrivateEventService) {}

  public sendBundleStatus(
    bundleEventMap: Partial<Record<Status, BundleEvent[]>>,
  ) {
    this.privateEventService.sendBundleStatus(bundleEventMap);
  }
}
