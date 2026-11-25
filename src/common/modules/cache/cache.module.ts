import { Module } from '@nestjs/common';
import { CacheService } from './cache.service';
import { LocalCacheService } from './provider/local-cache.service';

@Module({
  providers: [{ provide: CacheService, useClass: LocalCacheService }],
  exports: [CacheService],
})
export class CacheModule {}
