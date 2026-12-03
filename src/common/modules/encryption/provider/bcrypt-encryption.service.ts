import * as bcrypt from 'bcrypt';
import { EncryptionService } from '../encryption.service';
import { Injectable } from '@nestjs/common';
import { createHash, timingSafeEqual } from 'crypto';

@Injectable()
export class BcryptEncryptionService extends EncryptionService {
  public async createPasswordInCache(value: string): Promise<string> {
    return createHash('sha256').update(value).digest('hex');
  }
  public async comparePasswordInCache(
    password: string,
    hashedPassword: string,
  ): Promise<boolean> {
    const input = createHash('sha256').update(password).digest();
    const buffer = Buffer.from(hashedPassword, 'hex'); // Buffer
    if (input.length !== buffer.length) {
      return false;
    }
    return timingSafeEqual(input, buffer);
  }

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
