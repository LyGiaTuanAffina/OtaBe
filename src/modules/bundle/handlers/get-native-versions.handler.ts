import { Injectable } from '@nestjs/common';
import { Like } from 'typeorm';
import { RESPONSE } from '../../../common/constants/response.constant';
import { AppException } from '../../../common/exceptions/app-exception';
import { RestResponse } from '../../../common/rest-response';
import { NativeVersion } from '../../../entities/NativeVersion';
import { GetNativeVersionsRequest } from '../dto/native-version/get-native-versions-request.dto';
import {
  BundlePaginationService,
  WhereType,
} from '../services/bundle-pagination.service';

@Injectable()
export class GetNativeVersionsHandler {
  constructor(
    private readonly bundlePaginationService: BundlePaginationService,
  ) {}

  public async handle(getNativeVersionsRequest: GetNativeVersionsRequest) {
    const where: WhereType<NativeVersion> = {};
    const appId = getNativeVersionsRequest.getAppId();

    if (!appId) {
      throw new AppException('App id is required', 2, 400);
    }

    where.appId = appId;

    const version = getNativeVersionsRequest.getVersion();
    if (version) {
      where.version = Like(`%${getNativeVersionsRequest.getVersion()}%`);
    }

    const baseGetResponse = await this.bundlePaginationService.baseGetHandle(
      NativeVersion,
      getNativeVersionsRequest,
      where,
      // không trả password về client
      {
        id: true,
        version: true,
        description: true,
        appId: true,
        createAt: true,
      },
    );
    const restResponse = new RestResponse(
      RESPONSE.COMMON.SUCCESS.code,
      RESPONSE.COMMON.SUCCESS.message,
      baseGetResponse,
    );
    return restResponse;
  }
}
