import { Server } from 'socket.io';
import { AuthSocket } from '../../auth/guards/interface/auth-socket.interface';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PrivateEventService {
  private readonly clientMap = new Map<String, AuthSocket>();
  private server?: Server;

  public setServer(server: Server) {
    this.server = server;
  }

  public handleConnect(client: AuthSocket) {
    const tokenPayload = client.tokenPayload;
    this.clientMap.set(tokenPayload.getUsername(), client);
  }

  public handleDisconnect(client: AuthSocket) {
    const tokenPayload = client.tokenPayload;
    this.clientMap.delete(tokenPayload.getUsername());
  }

  public getServer() {
    return this.server;
  }
}
