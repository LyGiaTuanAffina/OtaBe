import { Injectable } from '@nestjs/common';
import { Server } from 'socket.io';
import { AuthSocket } from '../../auth/guards/interface/auth-socket.interface';
import { BundleStatusManager, Status } from '../../bundle/bundle-status-manager';
import {
  BundleEvent,
  BundleEventType,
} from '../../bundle/dto/event/bundle-event.dto';

@Injectable()
export class PrivateEventService {
  private server?: Server;

  constructor(private readonly bundleStatusManager: BundleStatusManager) {}

  public setServer(server: Server) {
    this.server = server;
  }

  public handleConnect(client: AuthSocket) {
    client.emit(
      BundleEventType.BUNDLE_STATUS,
      this.bundleStatusManager.getBundleEvents(),
    );
  }

  public sendBundleStatus(bundleEventMap: Partial<Record<Status, BundleEvent[]>>) {
    this.server?.emit(BundleEventType.BUNDLE_STATUS, bundleEventMap);
  }
}
