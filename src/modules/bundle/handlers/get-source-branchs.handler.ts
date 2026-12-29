import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RESPONSE } from '../../../common/constants/response.constant';
import { AppException } from '../../../common/exceptions/app-exception';
import { RestResponse } from '../../../common/rest-response';
import { App } from '../../../entities/App';
import { GetBranchsRequest } from '../dto/app/get-branchs-request.dto';
import { BundleSourceHostingService } from '../services/bundle-source-hosting.service';

@Injectable()
export class GetSourceBranchsHandler {
  constructor(
    private readonly bundleSourceHostingService: BundleSourceHostingService,
    private readonly dataSource: DataSource,
  ) {}

  public async handle(getBranchsRequest: GetBranchsRequest) {
    const foundApp = await this.dataSource.manager.findOneBy(App, {
      id: getBranchsRequest.getAppId(),
    });
    if (!foundApp) {
      throw new AppException('App is not found', 2, 400);
    }
    const getBranchsResponse =
      await this.bundleSourceHostingService.getSourceBranchs(foundApp.repoLink);

    return new RestResponse(
      RESPONSE.COMMON.SUCCESS.code,
      RESPONSE.COMMON.SUCCESS.message,
      getBranchsResponse,
    );
  }
}
