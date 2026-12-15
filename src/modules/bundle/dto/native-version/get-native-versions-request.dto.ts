import { IsOptional, IsString } from 'class-validator';
import { BaseGetRequest } from '../base/base-get-request.dto';

export class GetNativeVersionsRequest extends BaseGetRequest {
  @IsString()
  @IsOptional()
  private readonly version?: string;

  @IsString()
  private readonly appId: string;

  constructor(from: string, limit: string, appId: string, version?: string) {
    super(from, limit);
    this.version = version;
    this.appId = appId;
  }

  public getVersion() {
    return this.version;
  }

  public getAppId() {
    return this.appId;
  }
}
