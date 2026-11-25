import { Module } from '@nestjs/common';
import { CloudinaryStorageService } from './provider/cloudinary-storage.service';
import { StorageService } from './storage.service';

@Module({
  providers: [{ provide: StorageService, useClass: CloudinaryStorageService }],
  exports: [StorageService],
})
export class StorageModule {}
