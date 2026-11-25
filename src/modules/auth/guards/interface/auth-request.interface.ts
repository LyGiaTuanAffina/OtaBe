import { Request } from 'express';
import { TokenPayload } from '../dto/token-payload.dto';

export interface AuthRequest extends Request {
  tokenPayload: TokenPayload | undefined;
}
