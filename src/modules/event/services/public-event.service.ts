import { Injectable } from '@nestjs/common';
import { PrivateEventService } from './private-event.service';

@Injectable()
export class PublicEventService {
  constructor(private readonly privateEventService: PrivateEventService) {}

  public sendAll(key: string, data: any) {
    this.privateEventService.getServer()?.emit(key, { ...data });
  }
}
