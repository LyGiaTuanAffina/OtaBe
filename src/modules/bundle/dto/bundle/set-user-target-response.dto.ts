export class SetUserTargetResponse {
  constructor(
    private readonly deviceId: string,
    private readonly targetBundleId: string,
    private readonly platform: string,
  ) {}

  public getDeviceId() {
    return this.deviceId;
  }

  public getTargetBundleId() {
    return this.targetBundleId;
  }

  public getPlatform() {
    return this.platform;
  }
}
