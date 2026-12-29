import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RESPONSE } from '../../common/constants/response.constant';
import { AppException } from '../../common/exceptions/app-exception';
import { CacheService } from '../../common/modules/cache/cache.service';
import { EncryptionService } from '../../common/modules/encryption/encryption.service';
import { SingleRunner } from '../../common/modules/utils/single-runner.service';
import { RestResponse } from '../../common/rest-response';
import { Admin } from '../../entities/Admin';
import { NativeVersion } from '../../entities/NativeVersion';
import { AdminLoginRequest } from './dto/login/admin-login-request.dto';
import { AppLoginRequest } from './dto/login/app-login-request.dto';
import { LoginResponse } from './dto/login/login-response.dto';
import { TokenPayload, TokenPayloadType } from './guards/dto/token-payload.dto';
import { AuthTokenService } from './token/auth-token.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly encryptionService: EncryptionService,
    private readonly authTokenService: AuthTokenService,
    private readonly cacheService: CacheService,
    private readonly singleRunner: SingleRunner,
  ) {}

  private readonly GET_NATIVE_VERSION_KEY =
    'GET_NATIVE_VERSION_KEY:nativeVersionId-';
  private readonly GET_APP_PASSWORD_PENDING_KEY = (
    nativeVersionId: string,
    cacheHashPassword: string,
  ) => {
    return `GET_APP_PASSWORD_PENDING_KEY:nativeVersionId-${nativeVersionId}:cacheHashPassword-${cacheHashPassword}`;
  };

  public async appLogin(appLoginRequest: AppLoginRequest) {
    const password = appLoginRequest.getPassword();
    const nativeVersionId = appLoginRequest.getNativeVersionId();

    const cacheHashPassword =
      await this.encryptionService.createPasswordInCache(password);

    let nativeVersion = await this.cacheService.get<NativeVersion>(
      `${this.GET_NATIVE_VERSION_KEY}${nativeVersionId}`,
    );

    if (!nativeVersion) {
      await this.singleRunner.run(
        this.GET_APP_PASSWORD_PENDING_KEY(nativeVersionId, cacheHashPassword),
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
            throw new AppException('Password or username is incorrect', 2, 400);
          }

          const result = await this.encryptionService.comparePassword(
            password,
            nativeVersion.password,
          );

          if (!result) {
            throw new AppException('Password or username is incorrect', 2, 400);
          }

          nativeVersion.password = cacheHashPassword;

          await this.cacheService.set(
            `${this.GET_NATIVE_VERSION_KEY}${nativeVersion.id}`,
            nativeVersion,
          );
        },
      );
    }

    nativeVersion = await this.cacheService.get<NativeVersion>(
      `${this.GET_NATIVE_VERSION_KEY}${nativeVersionId}`,
    );

    if (!nativeVersion) {
      throw new AppException('Internal Server Error', 1, 500);
    }

    const result = await this.encryptionService.comparePasswordInCache(
      password,
      nativeVersion.password,
    );

    if (!result) {
      throw new AppException('Password or username is incorrect', 2, 400);
    }

    const tokenPayload = new TokenPayload(
      TokenPayloadType.APP,
      appLoginRequest.getDeviceId(),
      '5m',
      appLoginRequest.getPlatform(),
      nativeVersion.id,
    );

    const accessToken = await this.authTokenService.generateToken(tokenPayload);
    const loginResponse = new LoginResponse(accessToken);
    const response = new RestResponse(
      RESPONSE.COMMON.SUCCESS.code,
      RESPONSE.COMMON.SUCCESS.message,
      loginResponse,
    );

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

    const res = await this.encryptionService.comparePassword(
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
    const response = new RestResponse(
      RESPONSE.COMMON.SUCCESS.code,
      RESPONSE.COMMON.SUCCESS.message,
      loginResponse,
    );

    return response;
  }
}
