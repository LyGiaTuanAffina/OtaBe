import { Module } from '@nestjs/common';
import { EncryptionService } from './encryption.service';
import { BcryptEncryptionService } from './provider/bcrypt-encryption.service';

@Module({
  providers: [
    { provide: EncryptionService, useClass: BcryptEncryptionService },
  ],
  exports: [EncryptionService],
})
export class EncryptionModule {}
