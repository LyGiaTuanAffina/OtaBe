import { Injectable } from '@nestjs/common';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { Platform } from '../../../common/enum/platform.enum';
import { AppException } from '../../../common/exceptions/app-exception';
import {
  TokenPayload,
  TokenPayloadType,
} from '../guards/dto/token-payload.dto';
type ExpiresIn = JwtSignOptions['expiresIn'];

@Injectable()
export class AuthTokenService {
  constructor(private readonly jwtService: JwtService) {
    for (const key of Object.keys(TokenPayloadType)) {
      const _key = key as keyof typeof TokenPayloadType;
      AuthTokenService.typeMap.set(
        TokenPayloadType[_key].valueOf(),
        TokenPayloadType[_key],
      );
    }
    AuthTokenService.expiresInMap.set(TokenPayloadType.ADMIN, '1h');
    AuthTokenService.expiresInMap.set(TokenPayloadType.APP, '5m');
  }
  public async generateToken(tokenPayload: TokenPayload) {
    const data = {
      type: tokenPayload.getType(),
      username: tokenPayload.getUsername(),
      nativeVersionId: tokenPayload.getNativeVersionId(),
      platform: tokenPayload.getPlatform(),
    };

    const token = await this.jwtService.signAsync(data, {
      expiresIn: tokenPayload.getExpriresIn(),
    });

    return token;
  }

  private static readonly typeMap = new Map<String, TokenPayloadType>();
  private static readonly expiresInMap = new Map<TokenPayloadType, ExpiresIn>();

  public async mapToTokenPayload(token: string) {
    const payload = await this.jwtService.verifyAsync(token);
    const username = payload.username;
    const type = AuthTokenService.typeMap.get(payload.type);
    if (!type) {
      throw new AppException('Token is incorrect', 1, 401);
    }
    const expiresIn = AuthTokenService.expiresInMap.get(type);
    const nativeVersionId = payload.nativeVersionId;
    const platform =
      payload.platform === 'android' ? Platform.ANDROID : Platform.IOS;
    const tokenPayload = new TokenPayload(
      type,
      username,
      expiresIn,
      platform,
      nativeVersionId,
    );
    return tokenPayload;
  }
}
