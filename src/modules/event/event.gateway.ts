import {
  OnGatewayConnection,
  OnGatewayInit,
  WebSocketGateway
} from '@nestjs/websockets';
import { ExtendedError, Server, Socket } from 'socket.io';
import { AdminAuthGuard } from '../auth/guards/admin-auth.guard';
import { AuthSocket } from '../auth/guards/interface/auth-socket.interface';
import { PrivateEventService } from './services/private-event.service';

@WebSocketGateway()
export class EventGateway implements OnGatewayConnection, OnGatewayInit {
  constructor(
    private readonly privateEventService: PrivateEventService,
    private readonly adminAuthGuard: AdminAuthGuard,
  ) {}

  public afterInit(server: Server) {
    this.privateEventService.setServer(server);
    server.use(
      (socket: Socket, next: (err?: ExtendedError | undefined) => void) => {
        this.adminAuthGuard.wsAuthenticate(socket, next);
      },
    );
  }

  public handleConnection(client: AuthSocket) {
    this.privateEventService.handleConnect(client);
  }
}
