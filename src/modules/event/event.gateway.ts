import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketGateway,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { AdminAuthGuard } from '../auth/guards/admin-auth.guard';
import { AuthSocket } from '../auth/guards/interface/auth-socket.interface';
import { PrivateEventService } from './services/private-event.service';

@WebSocketGateway()
export class EventGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit
{
  constructor(
    private readonly privateEventService: PrivateEventService,
    private readonly adminAuthGuard: AdminAuthGuard,
  ) {}

  public afterInit(server: Server) {
    this.privateEventService.setServer(server);
    const _afterInit = this.adminAuthGuard.wsAuthenticate.bind(
      this.adminAuthGuard,
    );
    server.use(_afterInit);
  }

  public handleConnection(client: Socket) {
    this.privateEventService.handleConnect(client as AuthSocket);
  }

  public handleDisconnect(client: Socket) {
    this.privateEventService.handleDisconnect(client as AuthSocket);
  }
}
