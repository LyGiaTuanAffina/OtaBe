import { IsOptional, IsString } from 'class-validator';
import { IsId } from '../../../../common/decorators/is-id.decorator';

export class CreateNativeVersionRequest {
  @IsString()
  private version: string;

  @IsString()
  @IsOptional()
  private description?: string;

  @IsId()
  private appId: string;

  @IsString()
  private password: string;

  constructor(
    version: string,
    appId: string,
    password: string,
    description?: string,
  ) {
    this.version = version;
    this.description = description;
    this.appId = appId;
    this.password = password;
  }

  public getVersion() {
    return this.version;
  }

  public getDescription() {
    return this.description;
  }

  public getAppId() {
    return this.appId;
  }

  public getPassword() {
    return this.password;
  }
}
