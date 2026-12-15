import { Injectable } from '@nestjs/common';
import { Server } from 'socket.io';
import { AuthSocket } from '../../auth/guards/interface/auth-socket.interface';
import { BundleStatusManager } from '../../bundle/bundle-status-manager';
import { BundleEvent } from '../../bundle/dto/event/bundle-event.dto';
import { EventType } from '../event.type';

@Injectable()
export class PrivateEventService {
  private server?: Server;

  constructor(private readonly bundleStatusManager: BundleStatusManager) {}

  public setServer(server: Server) {
    this.server = server;
  }

  public handleConnect(client: AuthSocket) {
    client.emit(
      EventType.CURRENT_STATUS,
      this.bundleStatusManager.getBundleEvents(),
    );
  }

  public sendBundleStatus(bundleEvent: BundleEvent) {
    this.server?.emit(EventType.NEW_STATUS, bundleEvent);
  }

  public sendResetStatus() {
    this.server?.emit(EventType.RESET_STATUS, true);
  }
}
