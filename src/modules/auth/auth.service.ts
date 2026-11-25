import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AppException } from '../../common/exceptions/app-exception';
import { EncryptionService } from '../../common/modules/encryption/encryption.service';
import { RestResponse } from '../../common/rest-response';
import { Admin } from '../../entities/Admin';
import { NativeVersion } from '../../entities/NativeVersion';
import { AdminLoginRequest } from './dto/login/admin-login-request.dto';
import { AppLoginRequest } from './dto/login/app-login-request.dto';
import { LoginResponse } from './dto/login/login-response.dto';
import { TokenPayload, TokenPayloadType } from './guards/dto/token-payload.dto';
import { AuthTokenService } from './token/auth-token.service';
import { CreateUserQueueService } from './services/create-user-queue.service';
import { User } from '../../entities/User';
import { CacheService } from '../../common/modules/cache/cache.service';
import { SingleRunner } from '../../common/modules/utils/single-runner.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly encryptionService: EncryptionService,
    private readonly authTokenService: AuthTokenService,
    private readonly createUserQueueService: CreateUserQueueService,
    private readonly cacheService: CacheService,
    private readonly singleRunner: SingleRunner,
  ) {}

  private readonly GET_APP_PASSWORD_KEY =
    'GET_APP_PASSWORD_KEY:nativeVersionId-';
  private readonly GET_APP_PASSWORD_PENDING_KEY =
    'GET_APP_PASSWORD_PENDING_KEY:nativeVersionId-';

  public async appLogin(appLoginRequest: AppLoginRequest) {
    const password = appLoginRequest.getPassword();
    const nativeVersionId = appLoginRequest.getNativeVersionId();

    let nativeVersion = await this.cacheService.get<NativeVersion>(
      `${this.GET_APP_PASSWORD_KEY}${nativeVersionId}`,
    );

    if (!nativeVersion) {
      await this.singleRunner.run(
        `${this.GET_APP_PASSWORD_PENDING_KEY}${nativeVersionId}`,
        async () => {
          const nativeVersion = await this.dataSource.manager.findOne(
            NativeVersion,
            {
              where: {
                id: nativeVersionId,
              },
            },
          );

          if (!nativeVersion) {
            throw new AppException('Password or username is incorrect', 3, 400);
          }
          this.cacheService.set(
            `${this.GET_APP_PASSWORD_KEY}${nativeVersion.id}`,
            nativeVersion,
          );
        },
      );
    }

    nativeVersion = await this.cacheService.get<NativeVersion>(
      `${this.GET_APP_PASSWORD_KEY}${nativeVersionId}`,
    );

    if (!nativeVersion) {
      throw new AppException('Internal Server Error', 1, 500);
    }

    const result = this.encryptionService.comparePassword(
      password,
      nativeVersion.password,
    );

    if (!result) {
      throw new AppException('Password or username is incorrect', 2, 400);
    }

    const user = new User();
    user.appId = nativeVersion.appId;
    user.deviceId = appLoginRequest.getDeviceId();
    user.currentNativeVersionId = nativeVersion.id;
    user.createAt = new Date();
    user.updateAt = new Date();

    this.createUserQueueService.push(user);

    const tokenPayload = new TokenPayload(
      TokenPayloadType.APP,
      appLoginRequest.getDeviceId(),
      '5m',
      appLoginRequest.getPlatform(),
      nativeVersion.id,
    );

    const accessToken = await this.authTokenService.generateToken(tokenPayload);
    const loginResponse = new LoginResponse(accessToken);
    const response = new RestResponse(1, 'Success', loginResponse);

    return response;
  }

  public async adminLogin(adminLoginRequest: AdminLoginRequest) {
    const password = adminLoginRequest.getPassword();
    const username = adminLoginRequest.getUsername();

    const admin = await this.dataSource.manager.findOne(Admin, {
      where: {
        username: username,
      },
    });

    if (!admin) {
      throw new AppException('Username or password is incorrect', 1, 400);
    }

    const res = this.encryptionService.comparePassword(
      password,
      admin.password,
    );

    if (!res) {
      throw new AppException('Username or password is incorrect', 1, 400);
    }

    const tokenPayload = new TokenPayload(
      TokenPayloadType.ADMIN,
      admin.username,
      '1h',
    );

    const token = await this.authTokenService.generateToken(tokenPayload);
    const loginResponse = new LoginResponse(token);
    const response = new RestResponse(1, 'Success', loginResponse);

    return response;
  }
}
