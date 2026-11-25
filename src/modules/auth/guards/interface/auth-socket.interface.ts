import { Socket } from 'socket.io';
import { TokenPayload } from '../dto/token-payload.dto';

export interface AuthSocket extends Socket {
  tokenPayload: TokenPayload;
}
