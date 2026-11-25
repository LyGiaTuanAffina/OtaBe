import { IsString, IsOptional } from 'class-validator';

export class CreateAppRequest {
  @IsString()
  private readonly name: string;

  @IsString()
  private readonly repoLink: string;

  @IsString()
  @IsOptional()
  private readonly description: string | undefined;

  constructor(name: string, repoLink: string, description?: string) {
    this.name = name;
    this.repoLink = repoLink;
    this.description = description;
  }

  public getName() {
    return this.name;
  }

  public getRepoLink() {
    return this.repoLink;
  }

  public getDescription() {
    return this.description;
  }
}
