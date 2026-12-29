import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RESPONSE } from '../../../common/constants/response.constant';
import { AppException } from '../../../common/exceptions/app-exception';
import { EncryptionService } from '../../../common/modules/encryption/encryption.service';
import { RestResponse } from '../../../common/rest-response';
import { App } from '../../../entities/App';
import { NativeVersion } from '../../../entities/NativeVersion';
import { CreateNativeVersionRequest } from '../dto/native-version/create-native-version-request.dto';
import { CreateNativeVersionResponse } from '../dto/native-version/create-native-version-response.dto';

@Injectable()
export class CreateNativeVersionHandler {
  constructor(
    private readonly dataSource: DataSource,
    private readonly encryptionService: EncryptionService,
  ) {}

  public async handle(createNativeVersionRequest: CreateNativeVersionRequest) {
    const foundApp = await this.dataSource.manager.findOneBy(App, {
      id: createNativeVersionRequest.getAppId(),
    });

    if (!foundApp) {
      throw new AppException(
        `Create native version fail, App not found, App id: ${createNativeVersionRequest.getAppId()}`,
        1,
        400,
      );
    }

    const nativeVersion = new NativeVersion();
    nativeVersion.appId = createNativeVersionRequest.getAppId();
    nativeVersion.description =
      createNativeVersionRequest.getDescription() ?? null;
    nativeVersion.version = createNativeVersionRequest.getVersion();
    nativeVersion.createAt = new Date();
    const rawPassword = createNativeVersionRequest.getPassword();
    nativeVersion.password =
      await this.encryptionService.hashPassword(rawPassword);

    const newNativeVersion = this.dataSource.manager.create(
      NativeVersion,
      nativeVersion,
    );

    await this.dataSource.manager.save(NativeVersion, newNativeVersion);

    const createNativeVersionResponse = new CreateNativeVersionResponse(
      newNativeVersion.id,
      newNativeVersion.version,
      newNativeVersion.appId,
      newNativeVersion.createAt,
      newNativeVersion.description,
    );

    const restResponse = new RestResponse(
      RESPONSE.COMMON.SUCCESS.code,
      RESPONSE.COMMON.SUCCESS.message,
      createNativeVersionResponse,
    );
    return restResponse;
  }
}
