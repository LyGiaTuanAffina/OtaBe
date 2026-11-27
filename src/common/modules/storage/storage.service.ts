import { ReadStream } from 'fs';
import { Platform } from '../../enum/platform.enum';

export abstract class StorageService {
  public abstract uploadFile(platform: Platform): Promise<string[]>;

  public abstract getFile(urls: string[]): Promise<Buffer>;

  public abstract uploadLocalStorage(
    file: Buffer,
    bundleId: string,
  ): Promise<void>;

  public abstract getLocalFile(bundleId: string): Promise<ReadStream>;

  public abstract checkLocalFileExist(fileName: string): Promise<boolean>;

  protected abstract getBundleBuffer(platform: Platform): Promise<Buffer>;
}
