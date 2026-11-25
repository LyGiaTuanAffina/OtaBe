import { ConfigService } from '@nestjs/config';
import { StorageService } from '../storage.service';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { AppException } from '../../../exceptions/app-exception';
import axios from 'axios';
import { Injectable } from '@nestjs/common';
import { LocalStorageService } from './local-storage.service';
import { Platform } from '../../../enum/platform.enum';

@Injectable()
export class CloudinaryStorageService extends LocalStorageService {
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
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { resource_type: 'raw' },
        (err, result) => {
          if (err) return reject(new AppException(`${err.message}`, 1, 400));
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
      this.configService.get<number>('FIZE_SIZE') ?? this.FIZE_SIZE;
    for (let i = 0; i < file.length; i += chunkSize) {
      chunks.push(file.subarray(i, i + chunkSize));
    }
    return chunks;
  }

  public async uploadFile(platform: Platform): Promise<string[]> {
    const buffer = await super.getBundleBuffer(platform);
    const chunks = this.splitFile(buffer);
    const results = await this.pushFile(chunks);
    const urls = results.map((result) => {
      return result?.url ?? '';
    });
    return urls;
  }

  private mergeFile(chunks: Buffer[]) {
    return Buffer.concat(chunks);
  }

  private async getFilePart(url: string) {
    const res = await axios.get<Buffer>(url, {
      responseType: 'arraybuffer',
    });
    return res.data;
  }

  public async getFile(urls: string[]) {
    const bundleLinkUrls = urls.map((url) => {
      return this.getFilePart(url);
    });
    const chunks = await Promise.all(bundleLinkUrls);
    const bundle = await this.mergeFile(chunks);
    return bundle;
  }
}
