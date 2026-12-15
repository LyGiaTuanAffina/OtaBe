import { IsNumberString, ValidateIf } from 'class-validator';

export abstract class BaseGetRequest {
  @ValidateIf((_, value) => value !== undefined)
  @IsNumberString()
  private readonly from?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsNumberString()
  private readonly quanity?: string;

  constructor(from?: string, quanity?: string) {
    this.from = from;
    this.quanity = quanity;
  }

  public getFrom() {
    return this.from;
  }

  public getQuanity() {
    return this.quanity;
  }
}
