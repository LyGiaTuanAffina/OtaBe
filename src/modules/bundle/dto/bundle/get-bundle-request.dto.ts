import { IsNumberString } from 'class-validator';

export class GetBundleRequest {
  @IsNumberString()
  private readonly bundleId: string;

  constructor(bundleId: string) {
    this.bundleId = bundleId;
  }
  public getBundleId() {
    return this.bundleId;
  }
}
