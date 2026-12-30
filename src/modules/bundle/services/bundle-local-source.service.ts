import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { exec, execSync } from 'child_process';
import { zipSync } from 'fflate';
import fs from 'fs/promises';
import path from 'path';
import { promisify } from 'util';
import { Platform } from '../../../common/enum/platform.enum';
import { BundleStatusManager } from '../bundle-status-manager';

@Injectable()
export class BundleLocalSourceService implements OnModuleInit {
  private readonly logger = new Logger(BundleLocalSourceService.name);

  constructor(private readonly bundleStatusManager: BundleStatusManager) {}

  // Tạo sẵn thư mục chứa bundle khi khởi động, thiếu thì react-native và hermes
  // không ghi được file
  public async onModuleInit() {
    for (const platform of Object.values(Platform)) {
      await fs.mkdir(`mobile/bundle/js/${platform}`, { recursive: true });
      await fs.mkdir(`mobile/bundle/hbc/${platform}`, { recursive: true });
    }
    this.logger.log('Bundle folders are ready');
  }

  private readonly execAsync = promisify(exec);

  private readonly EXEC_OPTIONS = { maxBuffer: 50 * 1024 * 1024 };

  private getRemoveDirCmd() {
    switch (process.platform) {
      case 'win32':
        return 'rmdir /s /q mobile\\src';
      default:
        return 'rm -rf mobile/src';
    }
  }

  public async clearOldSource(handle?: (data: string) => void): Promise<void> {
    this.bundleStatusManager.goNextStatus();
    handle?.('Start remove old source');
    try {
      this.logger.log('Start remove old source');
      const exec = this.execAsync(this.getRemoveDirCmd(), this.EXEC_OPTIONS);
      exec.child.stdout?.on('data', (chunk) => {
        handle?.(chunk.toString());
      });
      exec.child.stderr?.on('data', (chunk) => {
        handle?.(chunk.toString());
      });
      await exec;
    } catch (ex: any) {
      this.logger.error('Fail remove dir', ex.message);
    }
  }

  public async installSourceModules(
    handle?: (data: string) => void,
  ): Promise<void> {
    this.bundleStatusManager.goNextStatus();
    handle?.('Start install package');
    this.logger.log('Start install package');
    const exec = this.execAsync(
      'cd mobile/src && npm i --legacy-peer-deps',
      this.EXEC_OPTIONS,
    );
    exec.child.stdout?.on('data', (chunk) => {
      handle?.(chunk.toString());
    });
    exec.child.stderr?.on('data', (chunk) => {
      handle?.(chunk.toString());
    });
    await exec;
  }

  private async buildJsBundle(
    platform: Platform,
    handle?: (data: string) => void,
  ): Promise<void> {
    this.logger.log('Start build js bundle');
    // Xoá ảnh của lần build trước, có thể là của app khác
    await fs.rm(this.getAssetDir(platform), { recursive: true, force: true });

    const exec = this.execAsync(
      `cd mobile/src && npx react-native bundle --platform ${platform} --dev false --entry-file index.js --bundle-output ../bundle/js/${platform}/bundle.js --assets-dest ../bundle/js/${platform}/res --reset-cache`,
      this.EXEC_OPTIONS,
    );
    exec.child.stdout?.on('data', (chunk) => {
      handle?.(chunk.toString());
    });
    exec.child.stderr?.on('data', (chunk) => {
      handle?.(chunk.toString());
    });

    await exec;
  }

  private async checkVersion() {
    const version = execSync(
      `cd mobile/src && node -p "require('react-native/package.json').version"`,
      { stdio: ['ignore', 'pipe', 'pipe'], ...this.EXEC_OPTIONS },
    )
      .toString()
      .trim();
    return version;
  }

  private readonly osMap = {
    win32: 'win64-bin',
    darwin: 'osx-bin',
    linux: 'linux64-bin',
  };

  private baseBuildRNPath(dir: string[]) {
    const key = process.platform as keyof typeof this.osMap;
    let path = [
      ...dir,
      this.osMap[key],
      process.platform == 'win32' ? 'hermesc.exe' : 'hermesc',
    ];
    return path.join(process.platform === 'win32' ? '\\' : '/');
  }

  private buildRN68Path() {
    return this.baseBuildRNPath([
      'mobile',
      'src',
      'node_modules',
      'hermes-engine',
    ]);
  }

  private buildRN82Path() {
    return this.baseBuildRNPath([
      'mobile',
      'src',
      'node_modules',
      'react-native',
      'sdks',
      'hermesc',
    ]);
  }

  private buildRNCurrentPath() {
    return this.baseBuildRNPath([
      'mobile',
      'src',
      'node_modules',
      'hermes-compiler',
      'hermesc',
    ]);
  }

  private async getHermesPath() {
    const rnVersion = await this.checkVersion();
    const number = Number(rnVersion.substring(2, 4));
    const key = number < 69 ? '0.1.0' : number < 82 ? '0.2.0' : 'current';
    const hermesPathMap = {
      '0.1.0': this.buildRN68Path(),
      '0.2.0': this.buildRN82Path(),
      current: this.buildRNCurrentPath(),
    };

    return hermesPathMap[key];
  }

  private async buildHbcBundle(
    platform: Platform,
    handle?: (data: string) => void,
  ): Promise<void> {
    this.logger.log('Start build hbc bundle');

    const hermesPath = await this.getHermesPath();

    const exec = this.execAsync(
      `${hermesPath} -emit-binary -out=mobile/bundle/hbc/${platform}/bundle mobile/bundle/js/${platform}/bundle.js`,
      this.EXEC_OPTIONS,
    );

    exec.child.stdout?.on('data', (chunk) => {
      handle?.(chunk.toString());
    });

    exec.child.stderr?.on('data', (chunk) => {
      handle?.(chunk.toString());
    });

    await exec;
  }

  private getAssetDir(platform: Platform) {
    return path.join('mobile', 'bundle', 'js', platform, 'res');
  }

  // Nén bundle và ảnh thành 1 file zip, ghi đè lên file bundle sẽ được upload.
  // Ảnh phải nằm cạnh bundle vì React Native tìm ảnh ở đó
  private async packAssets(
    platform: Platform,
    handle?: (data: string) => void,
  ): Promise<void> {
    const bundlePath = path.join('mobile', 'bundle', 'hbc', platform, 'bundle');
    const files: Record<string, Uint8Array> = {
      bundle: await fs.readFile(bundlePath),
    };

    // Không có thư mục này khi app không dùng ảnh nào
    const assetDir = this.getAssetDir(platform);
    await fs.mkdir(assetDir, { recursive: true });
    const entries = await fs.readdir(assetDir, {
      recursive: true,
      withFileTypes: true,
    });
    for (const entry of entries.filter((item) => item.isFile())) {
      const filePath = path.join(entry.parentPath, entry.name);
      const name = path.relative(assetDir, filePath).split(path.sep).join('/');
      files[name] = await fs.readFile(filePath);
    }

    await fs.writeFile(bundlePath, zipSync(files));
    const message = `Packed bundle with ${Object.keys(files).length - 1} asset files`;
    this.logger.log(message);
    handle?.(message);
  }

  private async insertEnv(env: Record<string, string>): Promise<void> {
    this.logger.log('Start insert .env file');
    let envContent = '';
    Object.keys(env).forEach((key) => {
      envContent += `${key}=${env[key]}\n`;
    });
    await fs.writeFile('./mobile/src/.env', envContent, 'utf8');
  }

  public async buildBundle(
    env: Record<string, string>,
    platform: Platform,
    handle?: (data: string) => void,
  ) {
    this.bundleStatusManager.goNextStatus();
    handle?.('Start build bundle');
    await this.insertEnv(env);
    await this.buildJsBundle(platform, handle);
    await this.buildHbcBundle(platform, handle);
    await this.packAssets(platform, handle);
    this.bundleStatusManager.goNextStatus();
    handle?.('Build bundle success');
  }

  public async pushLocalStorage() {}
}
