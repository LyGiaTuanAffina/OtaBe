import { Injectable, Logger } from '@nestjs/common';
import { exec, ExecException } from 'child_process';
import fs from 'fs/promises';
import { Platform } from '../../../common/enum/platform.enum';
import { BundleStatusManager } from '../bundle-status-manager';
import { promisify } from 'util';
import { stdout } from 'process';

@Injectable()
export class BundleLocalSourceService {
  private readonly logger = new Logger(BundleLocalSourceService.name);

  constructor(private readonly bundleStatusManager: BundleStatusManager) {}

  private readonly execAsync = promisify(exec);

  public async clearOldSource(handle?: (data: string) => void): Promise<void> {
    this.bundleStatusManager.goNextStatus();
    try {
      this.logger.log('Start remove old source');
      const exec = this.execAsync('rmdir /s /q mobile\\src');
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
    this.logger.log('Start install package');
    const exec = this.execAsync('cd mobile\\src & npm i --legacy-peer-deps');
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

    const exec = this.execAsync(
      `cd mobile/src & npx react-native bundle --platform ${platform} --dev false --entry-file index.js --bundle-output ../bundle/js/${platform}/bundle.js --assets-dest ../bundle/js/${platform}/res --reset-cache`,
    );
    exec.child.stdout?.on('data', (chunk) => {
      handle?.(chunk.toString());
    });
    exec.child.stderr?.on('data', (chunk) => {
      handle?.(chunk.toString());
    });

    await exec;
  }

  private async buildHbcBundle(
    platform: Platform,
    handle?: (data: string) => void,
  ): Promise<void> {
    try {
      this.logger.log('Start build hbc bundle');

      const exec = this.execAsync(
        `mobile\\src\\node_modules\\hermes-compiler\\hermesc\\win64-bin\\hermesc.exe -emit-binary -out=mobile/bundle/hbc/${platform}/bundle mobile/bundle/js/${platform}/bundle.js`,
      );
      exec.child.stdout?.on('data', (chunk) => {
        handle?.(chunk.toString());
      });

      exec.child.stderr?.on('data', (chunk) => {
        handle?.(chunk.toString());
      });

      await exec;
    } catch (e: any) {
      this.logger.error(`Some error occur ${e.message}`);
    }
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
    await this.insertEnv(env);
    await this.buildJsBundle(platform, handle);
    await this.buildHbcBundle(platform, handle);
    this.bundleStatusManager.goNextStatus();
  }

  public async pushLocalStorage() {}
}
