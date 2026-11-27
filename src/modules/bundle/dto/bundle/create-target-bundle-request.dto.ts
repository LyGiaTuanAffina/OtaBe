import { IsString } from 'class-validator';

export class CreateTargetBundleRequest {
  @IsString()
  private readonly nativeVersionId: string;

  @IsString()
  private readonly bundleId: string;

  constructor(nativeVersionId: string, bundleId: string) {
    this.nativeVersionId = nativeVersionId;
    this.bundleId = bundleId;
  }

  public getNativeVersionId() {
    return this.nativeVersionId;
  }

  public getBundleId() {
    return this.bundleId;
  }
}
