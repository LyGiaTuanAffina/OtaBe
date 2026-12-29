// Nơi khai báo tập trung code và message của các response trả về cho client
export const RESPONSE = {
  COMMON: {
    SUCCESS: { code: 1, message: 'Success' },
  },

  APP: {
    CREATED: { code: 1, message: 'SUCCESS' },
  },

  BUNDLE: {
    START_CLONE_INSTALL: {
      code: 1,
      message: 'Start clone and install package',
    },
    START_BUILD_UPLOAD: {
      code: 1,
      message: 'Start build bundle and upload bundle',
    },
    START_UPLOAD: { code: 1, message: 'Start upload bundle' },
    RESET_SUCCESS: { code: 1, message: 'Reset success' },
    ROLLBACK_SUCCESS: { code: 2, message: 'Rollback success' },
    ERROR_REPORTED: { code: 1, message: 'Report error success' },
    ROLLBACK_CREATED: { code: 1, message: 'Create rollback success' },
    USER_TARGET_SET: { code: 1, message: 'Set user target success' },
    USER_TARGET_CLEARED: { code: 1, message: 'Clear user target success' },
    TARGET_CREATED: { code: 1, message: 'Create target bundle success' },
  },

  // Key phải trùng với enum Status trong bundle-status-manager.ts
  SOURCE_STATUS: {
    AVAILABLE: { code: 1, message: 'System is available' },
    CLEARING: { code: 2, message: 'Source is being cleared' },
    CLEAR_FAIL: { code: 3, message: 'Source is cleared fail' },
    CLONING: { code: 4, message: 'Source is being cloned' },
    CLONE_FAIL: { code: 5, message: 'Source is cloned fail' },
    INSTALLING: { code: 6, message: "Source's package is being installed" },
    INSTALL_SUCCESS: {
      code: 7,
      message: "Source's package is installed success",
    },
    INSTALL_FAIL: { code: 8, message: "Source's package is installed fail" },
    BUNDLING: { code: 9, message: 'Source is being bundled' },
    BUNDLE_SUCCESS: { code: 10, message: 'Source is bundled success' },
    BUNDLE_FAIL: { code: 11, message: 'Source is bundled fail' },
    VALIDATING_DATA: { code: 12, message: 'System start validate data' },
    START_BUNDLE: { code: 13, message: 'System start bundling' },
    BUNDLE_UPLOAD_FAIL: { code: 14, message: 'Bundle upload fail' },
    BUNDLE_UPLOADING: { code: 15, message: 'System start bundling' },
    BUNDLE_UPLOAD_SUCCESS: { code: 16, message: 'Upload bundle success' },
    VALIDATE_DATA_FAIL: { code: 17, message: 'Validate data fail' },
    DECODING_ENV: { code: 18, message: 'Decoding env' },
    DECODE_ENV_FAIL: { code: 19, message: 'Decode fail' },
  },
} as const;
