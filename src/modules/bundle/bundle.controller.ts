import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AdminAuthGuard } from '../auth/guards/admin-auth.guard';
import { AppAuthGuard } from '../auth/guards/app-auth.guard';
import { type AuthRequest } from '../auth/guards/interface/auth-request.interface';
import { BundleService } from './bundle.service';
import { CreateAppRequest } from './dto/app/create-app-request.dto';
import { GetAppsRequest } from './dto/app/get-apps-request.dto';
import { GetBranchsRequest } from './dto/app/get-branchs-request.dto';
import { CloneInstallPackageRequest } from './dto/bundle/clone-install-package-request.dto';
import { CreateBundleRequest } from './dto/bundle/create-bundle-request.dto';
import { CreateErrorReportRequest } from './dto/bundle/create-error-report-request.dto';
import { CreateRollbackRequest } from './dto/bundle/create-rollback-request.dto';
import { CreateTargetBundleRequest } from './dto/bundle/create-target-bundle-request.dto';
import { GetBundleRequest } from './dto/bundle/get-bundle-request.dto';
import { SetUserTargetRequest } from './dto/bundle/set-user-target-request.dto';
import { CreateNativeVersionRequest } from './dto/native-version/create-native-version-request.dto';
import { GetNativeVersionsRequest } from './dto/native-version/get-native-versions-request.dto';
import { GetBundlesRequest } from './dto/bundle/get-bundles-request.dto';
import { GetErrorReportsRequest } from './dto/error-report/get-error-reports-request.dto';
import { GetUsersRequest } from './dto/user/get-users-request.dto';

@Controller()
export class BundleController {
  constructor(private readonly bundleService: BundleService) {}

  @UseGuards(AdminAuthGuard)
  @Post('/bundle/build')
  public build(@Body() createBundleRequest: CreateBundleRequest) {
    return this.bundleService.buildBundleAndUpload(createBundleRequest);
  }

  @UseGuards(AdminAuthGuard)
  @Post('/bundle/status/rollback')
  public rollbackBundleStatus(@Query('isReset') isReset: boolean) {
    return this.bundleService.rollbackSourceStatus(isReset);
  }

  @UseGuards(AdminAuthGuard)
  @Post('/bundle/clone-install-package')
  public cloneAndInstallPackage(
    @Body() cloneInstallPackageRequest: CloneInstallPackageRequest,
  ) {
    return this.bundleService.cloneAndInstallPackage(
      cloneInstallPackageRequest,
    );
  }

  @UseGuards(AppAuthGuard)
  @Get('/bundle')
  public getBundleLinks(
    @Query() getBundleRequest: GetBundleRequest,
    @Req() request: AuthRequest,
  ) {
    return this.bundleService.getBundleLinks(getBundleRequest, request);
  }

  @UseGuards(AdminAuthGuard)
  @Get('/bundle/list')
  public getBundles(@Query() getBundlesRequest: GetBundlesRequest) {
    return this.bundleService.getBundles(getBundlesRequest);
  }

  @UseGuards(AppAuthGuard)
  @Get('/bundle/id')
  public getBundleId(@Req() request: AuthRequest) {
    return this.bundleService.getBundleId(request);
  }

  @UseGuards(AppAuthGuard)
  @Post('/bundle/report-error')
  public createErrorReport(
    @Body() createErrorReportRequest: CreateErrorReportRequest,
    @Req() request: AuthRequest,
  ) {
    return this.bundleService.createErrorReport(
      createErrorReportRequest,
      request,
    );
  }

  @UseGuards(AdminAuthGuard)
  @Post('/bundle/app')
  public createApp(@Body() createAppRequest: CreateAppRequest) {
    return this.bundleService.createApp(createAppRequest);
  }

  @UseGuards(AdminAuthGuard)
  @Get('/bundle/app')
  public getApps(@Query() getAppsRequest: GetAppsRequest) {
    return this.bundleService.getApps(getAppsRequest);
  }

  @UseGuards(AdminAuthGuard)
  @Get('/bundle/native-version')
  public getNativeVersions(
    @Query() getNativeVersionsRequest: GetNativeVersionsRequest,
  ) {
    return this.bundleService.getNativeVersions(getNativeVersionsRequest);
  }

  @UseGuards(AdminAuthGuard)
  @Post('/bundle/native-version')
  public createNativeVersion(
    @Body() createNativeVersionRequest: CreateNativeVersionRequest,
  ) {
    return this.bundleService.createNativeVersion(createNativeVersionRequest);
  }

  @UseGuards(AdminAuthGuard)
  @Post('bundle/target-bundle')
  public createTargetBundle(
    @Body() createNativeVersionRequest: CreateTargetBundleRequest,
  ) {
    return this.bundleService.createTargetBundle(createNativeVersionRequest);
  }

  @UseGuards(AdminAuthGuard)
  @Post('/bundle/rollback')
  public createRollback(@Body() createRollbackRequest: CreateRollbackRequest) {
    return this.bundleService.createRollback(createRollbackRequest);
  }

  @UseGuards(AdminAuthGuard)
  @Get('/bundle/user')
  public getUsers(@Query() getUsersRequest: GetUsersRequest) {
    return this.bundleService.getUsers(getUsersRequest);
  }

  @UseGuards(AdminAuthGuard)
  @Get('/bundle/error-report')
  public getErrorReports(
    @Query() getErrorReportsRequest: GetErrorReportsRequest,
  ) {
    return this.bundleService.getErrorReports(getErrorReportsRequest);
  }

  @UseGuards(AdminAuthGuard)
  @Post('/bundle/user-target')
  public setUserTarget(@Body() setUserTargetRequest: SetUserTargetRequest) {
    return this.bundleService.setUserTarget(setUserTargetRequest);
  }

  @UseGuards(AdminAuthGuard)
  @Post('/bundle/user-target/clear')
  public clearUserTarget() {
    return this.bundleService.clearUserTarget();
  }

  @UseGuards(AdminAuthGuard)
  @Get('/bundle/app/branch')
  public getSourceBranchs(@Query() getBranchsRequest: GetBranchsRequest) {
    return this.bundleService.getSourceBranchs(getBranchsRequest);
  }

  @UseGuards(AdminAuthGuard)
  @Post('/bundle/upload')
  public uploadBundle() {
    return this.bundleService.uploadBundleAgain();
  }
}
