export abstract class EncryptionService {
  abstract hashPassword(password: string): Promise<string>;

  abstract comparePassword(
    password: string,
    hashedPassword: string,
  ): Promise<boolean>;

  abstract comparePasswordInCache(
    password: string,
    hashedPassword: string,
  ): Promise<boolean>;

  abstract createPasswordInCache(value: string): Promise<string>;
}
