import { IsNotEmpty, IsString } from 'class-validator';
import { IsId } from '../../../../common/decorators/is-id.decorator';

export class CreateErrorReportRequest {
  @IsId()
  private readonly bundleId: string;

  @IsString()
  @IsNotEmpty()
  private readonly message: string;

  constructor(bundleId: string, message: string) {
    this.bundleId = bundleId;
    this.message = message;
  }

  public getBundleId() {
    return this.bundleId;
  }

  public getMessage() {
    return this.message;
  }
}
