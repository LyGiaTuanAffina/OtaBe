import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { IsId } from '../../../../common/decorators/is-id.decorator';

export class CreateErrorReportRequest {
  @IsId()
  private readonly bundleId: string;

  @IsString()
  @IsNotEmpty()
  // App cắt còn 4000 ký tự trước khi gửi, xem MAX_MESSAGE_LENGTH trong OtaService.kt
  @MaxLength(4000)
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
