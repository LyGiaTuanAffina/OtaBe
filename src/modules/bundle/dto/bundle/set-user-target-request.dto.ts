import { IsNotEmpty, IsString } from 'class-validator';
import { IsId } from '../../../../common/decorators/is-id.decorator';

export class SetUserTargetRequest {
  @IsString()
  @IsNotEmpty()
  private readonly deviceId: string;

  @IsId()
  private readonly bundleId: string;

  constructor(deviceId: string, bundleId: string) {
    this.deviceId = deviceId;
    this.bundleId = bundleId;
  }

  public getDeviceId() {
    return this.deviceId;
  }

  public getBundleId() {
    return this.bundleId;
  }
}
