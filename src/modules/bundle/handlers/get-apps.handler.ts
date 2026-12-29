import { Injectable } from '@nestjs/common';
import { Like } from 'typeorm';
import { RESPONSE } from '../../../common/constants/response.constant';
import { RestResponse } from '../../../common/rest-response';
import { App } from '../../../entities/App';
import { GetAppsRequest } from '../dto/app/get-apps-request.dto';
import {
  BundlePaginationService,
  WhereType,
} from '../services/bundle-pagination.service';

@Injectable()
export class GetAppsHandler {
  constructor(
    private readonly bundlePaginationService: BundlePaginationService,
  ) {}

  public async handle(getAppsRequest: GetAppsRequest) {
    const where: WhereType<App> = {};

    const name = getAppsRequest.getName();
    if (name) {
      where.name = Like(`%${getAppsRequest.getName()}%`);
    }

    const baseGetResponse = await this.bundlePaginationService.baseGetHandle(
      App,
      getAppsRequest,
      where,
    );

    const restResponse = new RestResponse(
      RESPONSE.COMMON.SUCCESS.code,
      RESPONSE.COMMON.SUCCESS.message,
      baseGetResponse,
    );
    return restResponse;
  }
}
