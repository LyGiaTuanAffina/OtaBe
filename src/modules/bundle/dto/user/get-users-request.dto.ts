import { IsOptional, IsString } from 'class-validator';
import { BaseGetRequest } from '../base/base-get-request.dto';

export class GetUsersRequest extends BaseGetRequest {
  @IsString()
  @IsOptional()
  private readonly deviceId?: string;

  constructor(deviceId?: string, from?: string, quanity?: string) {
    super(from, quanity);
    this.deviceId = deviceId;
  }

  public getDeviceId() {
    return this.deviceId;
  }
}
