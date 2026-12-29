import { Injectable } from '@nestjs/common';
import {
  DataSource,
  EntityTarget,
  FindOptionsSelect,
  FindOptionsWhere,
  ObjectLiteral,
} from 'typeorm';
import { BaseGetRequest } from '../dto/base/base-get-request.dto';
import { BaseGetResponse } from '../dto/base/base-get-response.dto';

export type WhereType<T> =
  FindOptionsWhere<T> | FindOptionsWhere<T>[] | undefined;

@Injectable()
export class BundlePaginationService {
  constructor(private readonly dataSource: DataSource) {}

  public async baseGetHandle<T extends ObjectLiteral>(
    entityTarget: EntityTarget<T>,
    baseGetRequest: BaseGetRequest,
    where: WhereType<T>,
    select?: FindOptionsSelect<T>,
  ) {
    const from = Number(baseGetRequest.getFrom() ?? 0);
    const quanity = Number(baseGetRequest.getQuanity() ?? 10);

    const [entities, entitiesQuanity] =
      await this.dataSource.manager.findAndCount(entityTarget, {
        skip: from,
        take: quanity,
        where: where,
        select: select,
      });

    const baseGetResponse = new BaseGetResponse(entities, entitiesQuanity);

    return baseGetResponse;
  }
}
