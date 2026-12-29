import { Matches, ValidateIf } from 'class-validator';

export abstract class BaseGetRequest {
  @ValidateIf((_, value) => value !== undefined)
  @Matches(/^\d{1,15}$/, {
    message: 'from must be a non-negative integer',
  })
  private readonly from?: string;

  @ValidateIf((_, value) => value !== undefined)
  @Matches(/^([1-9]\d?|100)$/, {
    message: 'quanity must be an integer from 1 to 100',
  })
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
