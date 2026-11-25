import { IsEnum, IsString } from 'class-validator';
import { Platform } from '../../../../common/enum/platform.enum';

export class CloneInstallPackageRequest {
  @IsString()
  private nativeVersionId: string;

  @IsString()
  private branch: string;

  @IsString()
  private bundleVersion: string;

  @IsEnum(Platform)
  private platform: Platform;

  constructor(
    nativeVersionId: string,
    branch: string,
    version: string,
    platform: Platform,
  ) {
    this.nativeVersionId = nativeVersionId;
    this.branch = branch;
    this.bundleVersion = version;
    this.platform = platform;
  }

  public getNativeVersionId() {
    return this.nativeVersionId;
  }

  public getBranch() {
    return this.branch;
  }

  public getBundleVersion() {
    return this.bundleVersion;
  }

  public getPlatform() {
    return this.platform;
  }
}
