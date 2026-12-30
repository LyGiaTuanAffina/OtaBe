import { IsEnum, IsOptional, IsString } from 'class-validator';
import { IsId } from '../../../../common/decorators/is-id.decorator';
import { Platform } from '../../../../common/enum/platform.enum';
import { BaseGetRequest } from '../base/base-get-request.dto';

export class GetBundlesRequest extends BaseGetRequest {
  @IsString()
  @IsOptional()
  private readonly version?: string;

  @IsId()
  @IsOptional()
  private readonly appId?: string;

  @IsId()
  @IsOptional()
  private readonly nativeVersionId?: string;

  @IsEnum(Platform)
  @IsOptional()
  private readonly platform?: Platform;

  constructor(
    version?: string,
    from?: string,
    quanity?: string,
    nativeVersionId?: string,
    platform?: Platform,
    appId?: string,
  ) {
    super(from, quanity);
    this.version = version;
    this.nativeVersionId = nativeVersionId;
    this.platform = platform;
    this.appId = appId;
  }

  public getVersion() {
    return this.version;
  }

  public getAppId() {
    return this.appId;
  }

  public getNativeVersionId() {
    return this.nativeVersionId;
  }

  public getPlatform() {
    return this.platform;
  }
}
