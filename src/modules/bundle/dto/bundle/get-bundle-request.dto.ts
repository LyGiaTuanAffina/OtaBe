import { IsId } from '../../../../common/decorators/is-id.decorator';

export class GetBundleRequest {
  @IsId()
  private readonly bundleId: string;

  constructor(bundleId: string) {
    this.bundleId = bundleId;
  }
  public getBundleId() {
    return this.bundleId;
  }
}
