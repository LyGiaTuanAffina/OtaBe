import { JwtSignOptions } from '@nestjs/jwt';
import { Platform } from '../../../../common/enum/platform.enum';

export enum TokenPayloadType {
  ADMIN = 'ADMIN',
  APP = 'APP',
}

type ExpiresIn = JwtSignOptions['expiresIn'];

export class TokenPayload {
  constructor(
    private readonly type: TokenPayloadType,
    private readonly username: string,
    private readonly expiresIn: ExpiresIn,
    private readonly platform?: Platform,
    private readonly nativeVersionId?: string,
  ) {}

  public getType() {
    return this.type;
  }

  public getUsername() {
    return this.username;
  }

  public getExpriresIn() {
    return this.expiresIn;
  }
  public getNativeVersionId() {
    return this.nativeVersionId;
  }

  public getPlatform() {
    return this.platform;
  }
}
