import { IsString } from 'class-validator';

export class GetBundleRequest {
  @IsString()
  private readonly bundleId: string;

  constructor(bundleId: string) {
    this.bundleId = bundleId;
  }
  public getBundleId() {
    return this.bundleId;
  }
}