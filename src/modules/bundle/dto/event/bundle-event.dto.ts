import { Status } from '../../bundle-status-manager';

export enum BundleEventType {
  BUNDLE_STATUS = 'BUNDLE_STATUS',
}

export class BundleEvent {
  constructor(
    private readonly status: Status,
    private readonly message: string,
  ) {}

  public getStatus() {
    return this.status;
  }

  public getData() {
    return this.message;
  }
}
