import { IsOptional, IsString } from 'class-validator';
import { BaseGetRequest } from '../base/base-get-request.dto';

export class GetAppsRequest extends BaseGetRequest {
  @IsString()
  @IsOptional()
  private readonly name?: string;

  constructor(name?: string, from?: string, limit?: string) {
    super(from, limit);
    this.name = name;
  }

  public getName() {
    return this.name;
  }
}
