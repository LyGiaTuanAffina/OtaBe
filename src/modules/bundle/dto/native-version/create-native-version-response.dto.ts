export class CreateNativeVersionResponse {
  constructor(
    private readonly id: string,
    private readonly version: string,
    private readonly appId: string,
    private readonly createdAt: Date,
    private readonly description: string | null,
  ) {}

  public getId() {
    return this.id;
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

  public getCreatedAt() {
    return this.createdAt;
  }
}
