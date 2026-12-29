import { Platform } from '../../../common/enum/platform.enum';

const USER_TARGET_BUNDLE_PREFIX = 'USER_TARGET_BUNDLE:';

export const BUNDLE_CACHE_KEY = {
  USER_TARGET_BUNDLE_PREFIX,
  USER_TARGET_BUNDLE_KEY: (deviceId: string) => {
    return `${USER_TARGET_BUNDLE_PREFIX}deviceId-${deviceId}`;
  },
  GET_BUNDLE_ID_PENDING_KEY: (
    nativeVersionId: string,
    platform: Platform,
    targetVersion: string | null,
  ) => {
    return `GET_BUNDLE_ID_PENDING:nativeVersionId-${nativeVersionId}:platform:${platform}:targetVersion-${targetVersion}`;
  },
  // Đổi giá trị mỗi khi admin đổi target
  TARGET_VERSION_KEY: (nativeVersionId: string, platform: Platform) => {
    return `TARGET_VERSION:nativeVersionId-${nativeVersionId}:platform-${platform}`;
  },
  GET_BUNDLE_ID_KEY: (nativeVersionId: string, platform: Platform) => {
    return `GET_BUNDLE_ID:nativeVersionId-${nativeVersionId}:platform-${platform}`;
  },
  GET_BUNDLE_KEY: (nativeVerionId: string, bundleId: string) => {
    return `GET_BUNDLE:nativeVersionId-${nativeVerionId}:bundleId-${bundleId}`;
  },
  GET_BUNDLE_PENDING_KEY: (nativeVerionId: string, bundleId: string) => {
    return `GET_BUNDLE_PENDING:nativeVersionId-${nativeVerionId}:bundleId-${bundleId}`;
  },
};
