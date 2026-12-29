import { IsId } from '../../../../common/decorators/is-id.decorator';

export class GetBranchsRequest {
  @IsId()
  private readonly appId: string;

  constructor(appId: string) {
    this.appId = appId;
  }

  public getAppId() {
    return this.appId;
  }
}
