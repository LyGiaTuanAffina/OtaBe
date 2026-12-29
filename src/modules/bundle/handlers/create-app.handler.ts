import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RESPONSE } from '../../../common/constants/response.constant';
import { RestResponse } from '../../../common/rest-response';
import { App } from '../../../entities/App';
import { CreateAppRequest } from '../dto/app/create-app-request.dto';

@Injectable()
export class CreateAppHandler {
  private readonly logger = new Logger(CreateAppHandler.name);

  constructor(private readonly dataSource: DataSource) {}

  public async handle(
    createAppRequest: CreateAppRequest,
  ): Promise<RestResponse<App | null>> {
    const app = new App();
    app.name = createAppRequest.getName();
    app.repoLink = createAppRequest.getRepoLink();
    app.description = createAppRequest.getDescription() ?? null;
    app.createdAt = new Date();
    const newApp = await this.dataSource.manager.save(App, app);
    const restResponse = new RestResponse(
      RESPONSE.APP.CREATED.code,
      RESPONSE.APP.CREATED.message,
      newApp,
    );
    this.logger.log(`Create app success, app id: ${newApp.id}`);
    return restResponse;
  }
}
