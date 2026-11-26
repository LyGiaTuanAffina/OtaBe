import * as bcrypt from 'bcrypt';
import { EncryptionService } from '../encryption.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BcryptEncryptionService extends EncryptionService {
  public async hashPassword(password: string) {
    const hashedPassword = await bcrypt.hash(password, 10);
    return hashedPassword;
  }

  public async comparePassword(
    password: string,
    hashedPassword: string,
  ): Promise<boolean> {
    return await bcrypt.compare(password, hashedPassword);
  }
}
