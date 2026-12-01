import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { readFile } from 'fs/promises';
import path from 'path';
import { Platform } from '../../../enum/platform.enum';
import { AppException } from '../../../exceptions/app-exception';
import { StorageService } from '../storage.service';

@Injectable()
export class CloudinaryStorageService extends StorageService {
  private readonly FIZE_SIZE = 5242880;

  constructor(private readonly configService: ConfigService) {
    super();
    cloudinary.config({
      cloud_name: this.configService.get('CLOUDINARY_CLOUD_NAME'),
      api_key: this.configService.get('CLOUDINARY_API_KEY'),
      api_secret: this.configService.get('CLOUDINARY_API_SECRET'),
      secure: true, // trả về URL https
    });
  }

  private async pushSource(
    buffer: Buffer,
  ): Promise<UploadApiResponse | undefined> {
    return await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { resource_type: 'raw', type: 'private' },
        (err, result) => {
          if (err) return reject(new AppException(`${err.message}`, 1, 500));
          resolve(result);
        },
      );
      stream.end(buffer);
    });
  }

  private async pushFile(buffers: Buffer[]) {
    const push = buffers.map((buffer) => {
      return this.pushSource(buffer);
    });

    return await Promise.all(push);
  }

  private splitFile(file: Buffer) {
    const chunks = [];
    const chunkSize =
      Number(this.configService.get<number>('FIZE_SIZE')) || this.FIZE_SIZE;
    for (let i = 0; i < file.length; i += chunkSize) {
      chunks.push(file.subarray(i, i + chunkSize));
    }
    return chunks;
  }

  public async uploadFile(platform: Platform): Promise<string[]> {
    const buffer = await this.getBundleBuffer(platform);
    const chunks = this.splitFile(buffer);
    const results = await this.pushFile(chunks);
    const urls = [];
    for (const result of results) {
      if (!result?.public_id) {
        throw new AppException('Cloud id is empty', 1, 500);
      }
      urls.push(result?.public_id);
    }
    return urls;
  }

  public async getSignLinks(ids: string[]): Promise<string[]> {
    const params = {
      resource_type: 'raw',
      type: 'private',
      expires_at: Math.floor(Date.now() / 1000) + 300,
    };

    return ids.map((id) => {
      return cloudinary.utils.private_download_url(id, '', params);
    });
  }

  protected async getBundleBuffer(platform: Platform): Promise<Buffer> {
    const filePath = path.join('mobile', 'bundle', 'hbc', platform, 'bundle');
    const buffer = await readFile(filePath);
    return buffer;
  }
}
