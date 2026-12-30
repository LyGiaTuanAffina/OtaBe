import { IsEnum, IsString, MaxLength } from 'class-validator';
import { IsId } from '../../../../common/decorators/is-id.decorator';
import { Platform } from '../../../../common/enum/platform.enum';

export class AppLoginRequest {
  @IsString()
  @MaxLength(50)
  private readonly deviceId: string;

  @IsId()
  private readonly nativeVersionId: string;

  @IsString()
  private readonly password: string;

  @IsEnum(Platform)
  private readonly platform: Platform;

  constructor(
    deviceId: string,
    nativeVersionId: string,
    password: string,
    platform: Platform,
  ) {
    this.deviceId = deviceId;
    this.nativeVersionId = nativeVersionId;
    this.password = password;
    this.platform = platform;
  }

  public getNativeVersionId() {
    return this.nativeVersionId;
  }

  public getPassword() {
    return this.password;
  }

  public getDeviceId() {
    return this.deviceId;
  }

  public getPlatform() {
    return this.platform;
  }
}
