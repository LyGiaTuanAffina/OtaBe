import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { AuthTokenService } from '../token/auth-token.service';
import { AuthGuard } from './auth.guard';
import { TokenPayloadType } from './dto/token-payload.dto';

@Injectable()
export class AppAuthGuard extends AuthGuard implements CanActivate {
  constructor(authTokenService: AuthTokenService) {
    super(authTokenService);
  }

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    await super.authenticate(context, TokenPayloadType.APP);
    return true;
  }
}
