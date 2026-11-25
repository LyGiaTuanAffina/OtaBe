import { ExecutionContext } from '@nestjs/common';
import { AppException } from '../../../common/exceptions/app-exception';
import { AuthTokenService } from '../token/auth-token.service';
import { TokenPayloadType } from './dto/token-payload.dto';
import { AuthRequest } from './interface/auth-request.interface';

export abstract class AuthGuard {
  constructor(private readonly authTokenService: AuthTokenService) {}

  protected async getTokenPayload(token: string, type: TokenPayloadType) {
    try {
      const payload = await this.authTokenService.mapToTokenPayload(token);
      if (payload.getType() !== type) {
        throw new AppException('Permission deny', 403, 403);
      }
      return payload;
    } catch (e: any) {
      throw new AppException(`${e.message}`, 401, 401);
    }
  }

  protected extractToken(authorization?: String): string {
    if (!authorization) {
      throw new AppException('Unauthorization', 401, 401);
    }
    const [type, token] = authorization?.split(' ') ?? [];
    const res = type === 'Bearer' ? token : undefined;
    if (!res) {
      throw new AppException('Unauthorization', 401, 401);
    }
    return res;
  }

  public async authenticate(
    context: ExecutionContext,
    type: TokenPayloadType,
  ): Promise<void> {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const token = this.extractToken(request.headers.authorization);
    request.tokenPayload = await this.getTokenPayload(token, type);
  }
}
