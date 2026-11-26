export abstract class EncryptionService {
  abstract hashPassword(password: string): Promise<string>;

  abstract comparePassword(
    password: string,
    hashedPassword: string,
  ): Promise<boolean>;
}
