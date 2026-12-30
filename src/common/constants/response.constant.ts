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
} as const;
