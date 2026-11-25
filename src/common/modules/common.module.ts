import { Module } from '@nestjs/common';
import { EncryptionModule } from './encryption/encryption.module';
import { StorageModule } from './storage/storage.module';
import { CacheModule } from './cache/cache.module';
import { SingleRunner } from './utils/single-runner.service';

@Module({
  imports: [StorageModule, EncryptionModule, CacheModule],
  providers: [SingleRunner],
  exports: [StorageModule, EncryptionModule, CacheModule, SingleRunner],
})
export class CommonModule {}
