import { IsOptional, IsString } from 'class-validator';
import { BaseGetRequest } from '../base/base-get-request.dto';

export class GetErrorReportsRequest extends BaseGetRequest {
  @IsString()
  @IsOptional()
  private readonly version?: string;

  @IsString()
  @IsOptional()
  private readonly deviceId?: string;

  constructor(
    version?: string,
    deviceId?: string,
    from?: string,
    quanity?: string,
  ) {
    super(from, quanity);
    this.version = version;
    this.deviceId = deviceId;
  }

  public getVersion() {
    return this.version;
  }

  public getDeviceId() {
    return this.deviceId;
  }
}
