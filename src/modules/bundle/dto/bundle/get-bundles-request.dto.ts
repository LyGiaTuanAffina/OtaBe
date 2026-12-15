import { IsOptional, IsString } from 'class-validator';
import { BaseGetRequest } from '../base/base-get-request.dto';

export class GetBundlesRequest extends BaseGetRequest {
  @IsString()
  @IsOptional()
  private readonly version?: string;

  constructor(version?: string, from?: string, quanity?: string) {
    super(from, quanity);
    this.version = version;
  }

  public getVersion() {
    return this.version;
  }
}
