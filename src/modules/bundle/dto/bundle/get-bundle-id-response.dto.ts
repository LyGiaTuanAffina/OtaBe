export class GetBundleIdResponse {
  constructor(private readonly bundleId: string) {}
  public getBundleId() {
    return this.bundleId;
  }
}
