import { IsString } from 'class-validator';

export class CreateBundleRequest {
  @IsString()
  private env: string;

  constructor(env: string) {
    this.env = env;
  }

  public getEnv() {
    return this.env;
  }
}
