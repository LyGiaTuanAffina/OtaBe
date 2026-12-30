import { Injectable } from '@nestjs/common';
import { AppException } from '../../common/exceptions/app-exception';
import { Platform } from '../../common/enum/platform.enum';
import { BundleEvent } from './dto/event/bundle-event.dto';

export enum Status {
  AVAILABLE = 'AVAILABLE',
  VALIDATING_DATA = 'VALIDATING_DATA',
  CLEARING = 'CLEARING',
  CLONING = 'CLONING',
  INSTALLING = 'INSTALLING',
  INSTALL_SUCCESS = 'INSTALL_SUCCESS',

  START_BUNDLE = 'START_BUNDLE',
  DECODING_ENV = 'DECODING_ENV',
  BUNDLING = 'BUNDLING',
  BUNDLE_SUCCESS = 'BUNDLE_SUCCESS',
  BUNDLE_UPLOADING = 'BUNDLE_UPLOADING',
  BUNDLE_UPLOAD_SUCCESS = 'BUNDLE_UPLOAD_SUCCESS',

  VALIDATE_DATA_FAIL = 'VALIDATE_DATA_FAIL',
  CLEAR_FAIL = 'CLEAR_FAIL',
  CLONE_FAIL = 'CLONE_FAIL',
  INSTALL_FAIL = 'INSTALL_FAIL',
  DECODE_ENV_FAIL = 'DECODE_ENV_FAIL',
  BUNDLE_FAIL = 'BUNDLE_FAIL',
  BUNDLE_UPLOAD_FAIL = 'BUNDLE_UPLOAD_FAIL',
}

class CurrentSourceInfo {
  public branch: string = '';
  public commit: string = '';
  public nativeVersionId: string = '';
  public bundleVersion: string = '';
  public platform: Platform = Platform.ANDROID;
}

@Injectable()
export class BundleStatusManager {
  private bundleEventMap: Partial<Record<Status, BundleEvent[]>> = {
    [Status.AVAILABLE]: [
      new BundleEvent(Status.AVAILABLE, 'System is available'),
    ],
  };

  private status: Status = Status.AVAILABLE;
  public getStatus() {
    return this.status;
  }

  public addBundleEvent(bundleEvent: BundleEvent) {
    const status = bundleEvent.getStatus();
    const bundleEvents = this.bundleEventMap[status] ?? [];
    bundleEvents.push(bundleEvent);
    // Xóa rồi thêm lại để trạng thái mới nhất luôn nằm cuối, portal dựa vào thứ
    // tự này để biết trạng thái hiện tại
    delete this.bundleEventMap[status];
    this.bundleEventMap[status] = bundleEvents;
  }

  private clearBundleEvents() {
    this.bundleEventMap = {};
    this.bundleEventMap.AVAILABLE = [
      new BundleEvent(Status.AVAILABLE, 'System is available'),
    ];
  }

  public getBundleEvents() {
    return { ...this.bundleEventMap };
  }

  private readonly statusMap = new Map();
  private readonly failStatusMap = new Map();
  private readonly rollbackStatusMap = new Map();
  private readonly resetStatusMap = new Map();
  public static readonly Status = Status;
  public readonly currentSourceInfo = new CurrentSourceInfo();

  constructor() {
    this.statusMap.set(Status.AVAILABLE, Status.VALIDATING_DATA);
    this.statusMap.set(Status.VALIDATING_DATA, Status.CLEARING);
    this.statusMap.set(Status.CLEARING, Status.CLONING);
    this.statusMap.set(Status.CLONING, Status.INSTALLING);
    this.statusMap.set(Status.INSTALLING, Status.INSTALL_SUCCESS);
    this.statusMap.set(Status.INSTALL_SUCCESS, Status.START_BUNDLE);
    this.statusMap.set(Status.START_BUNDLE, Status.DECODING_ENV);
    this.statusMap.set(Status.DECODING_ENV, Status.BUNDLING);
    this.statusMap.set(Status.BUNDLING, Status.BUNDLE_SUCCESS);
    this.statusMap.set(Status.BUNDLE_SUCCESS, Status.BUNDLE_UPLOADING);
    this.statusMap.set(Status.BUNDLE_UPLOADING, Status.BUNDLE_UPLOAD_SUCCESS);

    this.failStatusMap.set(Status.VALIDATING_DATA, Status.VALIDATE_DATA_FAIL);
    this.failStatusMap.set(Status.CLONING, Status.CLONE_FAIL);
    this.failStatusMap.set(Status.CLEARING, Status.CLEAR_FAIL);
    this.failStatusMap.set(Status.INSTALLING, Status.INSTALL_FAIL);
    this.failStatusMap.set(Status.BUNDLING, Status.BUNDLE_FAIL);
    this.failStatusMap.set(Status.BUNDLE_UPLOADING, Status.BUNDLE_UPLOAD_FAIL);
    this.failStatusMap.set(Status.DECODING_ENV, Status.DECODE_ENV_FAIL);

    this.resetStatusMap.set(Status.VALIDATE_DATA_FAIL, Status.AVAILABLE);
    this.resetStatusMap.set(Status.CLONE_FAIL, Status.AVAILABLE);
    this.resetStatusMap.set(Status.CLEAR_FAIL, Status.AVAILABLE);
    this.resetStatusMap.set(Status.INSTALL_FAIL, Status.AVAILABLE);
    this.resetStatusMap.set(Status.BUNDLE_FAIL, Status.AVAILABLE);
    this.resetStatusMap.set(Status.DECODE_ENV_FAIL, Status.AVAILABLE);
    this.resetStatusMap.set(Status.INSTALL_SUCCESS, Status.AVAILABLE);
    this.resetStatusMap.set(Status.BUNDLE_SUCCESS, Status.AVAILABLE);
    this.resetStatusMap.set(Status.BUNDLE_UPLOAD_SUCCESS, Status.AVAILABLE);
    this.resetStatusMap.set(Status.BUNDLE_UPLOAD_FAIL, Status.AVAILABLE);

    this.rollbackStatusMap.set(Status.VALIDATE_DATA_FAIL, Status.AVAILABLE);
    this.rollbackStatusMap.set(Status.CLONE_FAIL, Status.AVAILABLE);
    this.rollbackStatusMap.set(Status.CLEAR_FAIL, Status.AVAILABLE);
    this.rollbackStatusMap.set(Status.INSTALL_FAIL, Status.AVAILABLE);
    this.rollbackStatusMap.set(Status.BUNDLE_FAIL, Status.INSTALL_SUCCESS);
    this.rollbackStatusMap.set(Status.DECODE_ENV_FAIL, Status.INSTALL_SUCCESS);
    this.rollbackStatusMap.set(
      Status.BUNDLE_UPLOAD_FAIL,
      Status.BUNDLE_SUCCESS,
    );
  }

  public goNextStatus() {
    this.status = this.statusMap.get(this.status);
  }

  public markFail() {
    const failStatus = this.failStatusMap.get(this.status);
    if (!failStatus) {
      throw new AppException('Status is not found', 1, 500);
    }
    this.status = failStatus;
  }

  public resetStatus() {
    const resetStatus = this.resetStatusMap.get(this.status);
    if (!resetStatus) {
      throw new AppException('Cannot reset', 2, 400);
    }
    this.clearBundleEvents();
    this.status = Status.AVAILABLE;
  }

  public rollbackStatus() {
    const rollbackStatus = this.rollbackStatusMap.get(this.status);
    if (!rollbackStatus) {
      throw new AppException('Cannot rollback', 2, 400);
    }
    // Về từ đầu thì bỏ log cũ, tránh lẫn với lần build sau
    if (rollbackStatus === Status.AVAILABLE) {
      this.clearBundleEvents();
    }
    this.status = rollbackStatus;
  }
}
