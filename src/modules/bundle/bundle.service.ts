import { Injectable } from '@nestjs/common';
import { AuthRequest } from '../auth/guards/interface/auth-request.interface';
import { CreateAppRequest } from './dto/app/create-app-request.dto';
import { GetAppsRequest } from './dto/app/get-apps-request.dto';
import { GetBranchsRequest } from './dto/app/get-branchs-request.dto';
import { CloneInstallPackageRequest } from './dto/bundle/clone-install-package-request.dto';
import { CreateBundleRequest } from './dto/bundle/create-bundle-request.dto';
import { CreateErrorReportRequest } from './dto/bundle/create-error-report-request.dto';
import { CreateRollbackRequest } from './dto/bundle/create-rollback-request.dto';
import { CreateTargetBundleRequest } from './dto/bundle/create-target-bundle-request.dto';
import { GetBundleRequest } from './dto/bundle/get-bundle-request.dto';
import { GetBundlesRequest } from './dto/bundle/get-bundles-request.dto';
import { SetUserTargetRequest } from './dto/bundle/set-user-target-request.dto';
import { CreateNativeVersionRequest } from './dto/native-version/create-native-version-request.dto';
import { GetNativeVersionsRequest } from './dto/native-version/get-native-versions-request.dto';
import { CloneAndInstallPackageHandler } from './handlers/clone-and-install-package.handler';
import { BuildBundleAndUploadHandler } from './handlers/build-bundle-and-upload.handler';
import { RollbackSourceStatusHandler } from './handlers/rollback-source-status.handler';
import { CreateAppHandler } from './handlers/create-app.handler';
import { CreateNativeVersionHandler } from './handlers/create-native-version.handler';
import { GetSourceBranchsHandler } from './handlers/get-source-branchs.handler';
import { CreateTargetBundleHandler } from './handlers/create-target-bundle.handler';
import { CreateRollbackHandler } from './handlers/create-rollback.handler';
import { CreateErrorReportHandler } from './handlers/create-error-report.handler';
import { GetBundleLinksHandler } from './handlers/get-bundle-links.handler';
import { GetBundleIdHandler } from './handlers/get-bundle-id.handler';
import { UploadBundleAgainHandler } from './handlers/upload-bundle-again.handler';
import { GetAppsHandler } from './handlers/get-apps.handler';
import { GetNativeVersionsHandler } from './handlers/get-native-versions.handler';
import { GetBundlesHandler } from './handlers/get-bundles.handler';
import { ClearUserTargetHandler } from './handlers/clear-user-target.handler';
import { SetUserTargetHandler } from './handlers/set-user-target.handler';
import { GetUsersHandler } from './handlers/get-users.handler';
import { GetErrorReportsHandler } from './handlers/get-error-reports.handler';
import { GetErrorReportsRequest } from './dto/error-report/get-error-reports-request.dto';
import { GetUsersRequest } from './dto/user/get-users-request.dto';

// Mỗi hàm chỉ gọi sang handler tương ứng trong thư mục handlers
@Injectable()
export class BundleService {
  constructor(
    private readonly cloneAndInstallPackageHandler: CloneAndInstallPackageHandler,
    private readonly buildBundleAndUploadHandler: BuildBundleAndUploadHandler,
    private readonly rollbackSourceStatusHandler: RollbackSourceStatusHandler,
    private readonly createAppHandler: CreateAppHandler,
    private readonly createNativeVersionHandler: CreateNativeVersionHandler,
    private readonly getSourceBranchsHandler: GetSourceBranchsHandler,
    private readonly createTargetBundleHandler: CreateTargetBundleHandler,
    private readonly createRollbackHandler: CreateRollbackHandler,
    private readonly createErrorReportHandler: CreateErrorReportHandler,
    private readonly getBundleLinksHandler: GetBundleLinksHandler,
    private readonly getBundleIdHandler: GetBundleIdHandler,
    private readonly uploadBundleAgainHandler: UploadBundleAgainHandler,
    private readonly getAppsHandler: GetAppsHandler,
    private readonly getNativeVersionsHandler: GetNativeVersionsHandler,
    private readonly getBundlesHandler: GetBundlesHandler,
    private readonly clearUserTargetHandler: ClearUserTargetHandler,
    private readonly getErrorReportsHandler: GetErrorReportsHandler,
    private readonly setUserTargetHandler: SetUserTargetHandler,
    private readonly getUsersHandler: GetUsersHandler,
  ) {}

  public cloneAndInstallPackage(
    cloneInstallPackageRequest: CloneInstallPackageRequest,
  ) {
    return this.cloneAndInstallPackageHandler.handle(
      cloneInstallPackageRequest,
    );
  }

  public buildBundleAndUpload(createBundleRequest: CreateBundleRequest) {
    return this.buildBundleAndUploadHandler.handle(createBundleRequest);
  }

  public rollbackSourceStatus(isReset: boolean) {
    return this.rollbackSourceStatusHandler.handle(isReset);
  }

  public createApp(createAppRequest: CreateAppRequest) {
    return this.createAppHandler.handle(createAppRequest);
  }

  public createNativeVersion(
    createNativeVersionRequest: CreateNativeVersionRequest,
  ) {
    return this.createNativeVersionHandler.handle(createNativeVersionRequest);
  }

  public getSourceBranchs(getBranchsRequest: GetBranchsRequest) {
    return this.getSourceBranchsHandler.handle(getBranchsRequest);
  }

  public createTargetBundle(
    createTargetBundleRequest: CreateTargetBundleRequest,
  ) {
    return this.createTargetBundleHandler.handle(createTargetBundleRequest);
  }

  public createRollback(createRollbackRequest: CreateRollbackRequest) {
    return this.createRollbackHandler.handle(createRollbackRequest);
  }

  public createErrorReport(
    createErrorReportRequest: CreateErrorReportRequest,
    request: AuthRequest,
  ) {
    return this.createErrorReportHandler.handle(
      createErrorReportRequest,
      request,
    );
  }

  public getBundleLinks(
    getBundleRequest: GetBundleRequest,
    request: AuthRequest,
  ) {
    return this.getBundleLinksHandler.handle(getBundleRequest, request);
  }

  public getBundleId(request: AuthRequest) {
    return this.getBundleIdHandler.handle(request);
  }

  public uploadBundleAgain() {
    return this.uploadBundleAgainHandler.handle();
  }

  public getApps(getAppsRequest: GetAppsRequest) {
    return this.getAppsHandler.handle(getAppsRequest);
  }

  public getNativeVersions(getNativeVersionsRequest: GetNativeVersionsRequest) {
    return this.getNativeVersionsHandler.handle(getNativeVersionsRequest);
  }

  public getBundles(getBundlesRequest: GetBundlesRequest) {
    return this.getBundlesHandler.handle(getBundlesRequest);
  }

  public getUsers(getUsersRequest: GetUsersRequest) {
    return this.getUsersHandler.handle(getUsersRequest);
  }

  public getErrorReports(getErrorReportsRequest: GetErrorReportsRequest) {
    return this.getErrorReportsHandler.handle(getErrorReportsRequest);
  }

  public setUserTarget(setUserTargetRequest: SetUserTargetRequest) {
    return this.setUserTargetHandler.handle(setUserTargetRequest);
  }

  public clearUserTarget() {
    return this.clearUserTargetHandler.handle();
  }
}
