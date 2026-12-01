import { Platform } from '../../enum/platform.enum';

export abstract class StorageService {
  public abstract uploadFile(platform: Platform): Promise<string[]>;

  public abstract getSignLinks(urls: string[]): Promise<string[]>;

  protected abstract getBundleBuffer(platform: Platform): Promise<Buffer>;
}
