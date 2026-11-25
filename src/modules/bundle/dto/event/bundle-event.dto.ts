
export enum BundleEventType {
  BUNDLE_STATUS = 'BUNDLE_STATUS',
}

export class BundleEvent {
  constructor(
    private readonly status: string,
    private readonly data: string,
  ) {}

  public getStatus() {
    return this.status;
  }

  public getData() {
    return this.data;
  }
}
