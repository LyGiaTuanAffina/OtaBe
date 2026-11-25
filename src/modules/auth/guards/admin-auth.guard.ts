import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from './auth.guard';
import { TokenPayloadType } from './dto/token-payload.dto';
import { AuthTokenService } from '../token/auth-token.service';
import { ExtendedError, Socket } from 'socket.io';
import { AuthSocket } from './interface/auth-socket.interface';

@Injectable()
export class AdminAuthGuard extends AuthGuard implements CanActivate {
  constructor(authTokenService: AuthTokenService) {
    super(authTokenService);
  }

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    await super.authenticate(context, TokenPayloadType.ADMIN);
    return true;
  }

  public async wsAuthenticate(
    socket: Socket,
    next: (err?: ExtendedError | undefined) => void,
  ) {
    try {
      const authSocket = socket as AuthSocket;
      const authorization = authSocket.handshake.headers.authorization;
      const token = super.extractToken(authorization);
      authSocket.tokenPayload = await super.getTokenPayload(
        token,
        TokenPayloadType.ADMIN,
      );
      next();
    } catch (ex: any) {
      next(ex);
    }
  }
}
