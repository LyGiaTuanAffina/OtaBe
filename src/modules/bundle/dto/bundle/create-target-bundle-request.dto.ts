import { IsId } from '../../../../common/decorators/is-id.decorator';

export class CreateTargetBundleRequest {
  @IsId()
  private readonly nativeVersionId: string;

  @IsId()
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
