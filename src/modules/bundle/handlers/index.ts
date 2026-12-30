import { CloneAndInstallPackageHandler } from './clone-and-install-package.handler';
import { BuildBundleAndUploadHandler } from './build-bundle-and-upload.handler';
import { RollbackSourceStatusHandler } from './rollback-source-status.handler';
import { CreateAppHandler } from './create-app.handler';
import { CreateNativeVersionHandler } from './create-native-version.handler';
import { GetSourceBranchsHandler } from './get-source-branchs.handler';
import { CreateTargetBundleHandler } from './create-target-bundle.handler';
import { CreateRollbackHandler } from './create-rollback.handler';
import { CreateErrorReportHandler } from './create-error-report.handler';
import { GetBundleLinksHandler } from './get-bundle-links.handler';
import { GetBundleIdHandler } from './get-bundle-id.handler';
import { UploadBundleAgainHandler } from './upload-bundle-again.handler';
import { GetAppsHandler } from './get-apps.handler';
import { GetNativeVersionsHandler } from './get-native-versions.handler';
import { GetBundlesHandler } from './get-bundles.handler';
import { ClearUserTargetHandler } from './clear-user-target.handler';
import { SetUserTargetHandler } from './set-user-target.handler';
import { GetUsersHandler } from './get-users.handler';
import { GetErrorReportsHandler } from './get-error-reports.handler';

export const BUNDLE_HANDLERS = [
  CloneAndInstallPackageHandler,
  BuildBundleAndUploadHandler,
  RollbackSourceStatusHandler,
  CreateAppHandler,
  CreateNativeVersionHandler,
  GetSourceBranchsHandler,
  CreateTargetBundleHandler,
  CreateRollbackHandler,
  CreateErrorReportHandler,
  GetBundleLinksHandler,
  GetBundleIdHandler,
  UploadBundleAgainHandler,
  GetAppsHandler,
  GetNativeVersionsHandler,
  GetBundlesHandler,
  ClearUserTargetHandler,
  SetUserTargetHandler,
  GetUsersHandler,
  GetErrorReportsHandler,
];
