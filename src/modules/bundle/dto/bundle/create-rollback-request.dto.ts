import { IsId } from '../../../../common/decorators/is-id.decorator';

export class CreateRollbackRequest {
  @IsId()
  private readonly currentBundleId: string;

  @IsId()
  private readonly targetBundleId: string;

  constructor(currentBundleId: string, targetBundleId: string) {
    this.currentBundleId = currentBundleId;
    this.targetBundleId = targetBundleId;
  }

  public getCurrentBundleId() {
    return this.currentBundleId;
  }

  public getTargetBundleId() {
    return this.targetBundleId;
  }
}
