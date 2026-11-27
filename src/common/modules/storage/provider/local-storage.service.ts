import path, { dirname } from 'path';
import { StorageService } from '../storage.service';
import { mkdir, writeFile, readFile } from 'fs/promises';
import { createReadStream, existsSync, ReadStream } from 'fs';
import { Platform } from '../../../enum/platform.enum';

export abstract class LocalStorageService extends StorageService {
  private getFilePath(fileName: string) {
    return path.join(process.cwd(), 'mobile', 'local-storage', fileName);
  }

  public async uploadLocalStorage(
    file: Buffer,
    fileName: string,
  ): Promise<void> {
    const filePath = this.getFilePath(fileName);
    await mkdir(dirname(filePath), {
      recursive: true,
    });
    await writeFile(filePath, file);
  }

  public async getLocalFile(fileName: string): Promise<ReadStream> {
    const filePath = this.getFilePath(fileName);
    return createReadStream(filePath);
  }

  public async checkLocalFileExist(fileName: string): Promise<boolean> {
    return existsSync(this.getFilePath(fileName));
  }

  protected async getBundleBuffer(platform: Platform): Promise<Buffer> {
    const filePath = path.join('mobile', 'bundle', 'hbc', platform, 'bundle');
    const buffer = await readFile(filePath);
    return buffer;
  }
}
