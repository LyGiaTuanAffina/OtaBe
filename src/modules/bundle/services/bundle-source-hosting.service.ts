import { Injectable, Logger } from '@nestjs/common';

import { simpleGit } from 'simple-git';
import { BundleStatusManager } from '../bundle-status-manager';
import { AppException } from '../../../common/exceptions/app-exception';
import { GetBranchsResponse } from '../dto/app/get-branchs-response.dto';

@Injectable()
export class BundleSourceHostingService {
  constructor(private readonly bundleStatusManager: BundleStatusManager) {}
  private readonly logger = new Logger(BundleSourceHostingService.name);
  private readonly git = simpleGit();

  public async cloneSource(
    repoLink: string,
    branch: string,
    handle?: (data: string) => void,
  ): Promise<string> {
    try {
      this.bundleStatusManager.goNextStatus();
      handle?.('Start clone new source');
      this.logger.log('Start clone new source');

      this.git.outputHandler((_, stdout, stderr) => {
        stdout.on('data', (chunk: Buffer) => handle?.(chunk.toString()));
        stderr.on('data', (chunk: Buffer) => {
          handle?.(chunk.toString());
        });
      });

      await this.git.clone(repoLink, 'mobile/src', [
        '--branch',
        branch,
        '--single-branch',
        '--depth',
        '1',
        '--progress',
      ]);

      const { latest } = await simpleGit('mobile/src').log({ maxCount: 1 });
      this.git.outputHandler(() => {});
      const commitMessage = latest?.message;
      return commitMessage ?? '';
    } catch (e: any) {
      throw new AppException(`Clone fail ${e.message}`, 5, 400);
    }
  }

  public async getSourceBranchs(repoLink: string) {
    try {
      this.logger.log('Start get source branches');

      const result = await this.git.listRemote(['--heads', repoLink]);

      if (!result.trim()) {
        return [];
      }

      const branchs = result
        .trim()
        .split('\n')
        .map((line) => {
          const [commit, ref] = line.split('\t');

          return new GetBranchsResponse.Branch(
            ref.replace('refs/heads/', ''),
            commit,
          );
        });
      return new GetBranchsResponse(branchs);
    } catch (e: any) {
      throw new AppException(e.message, 1, 400);
    }
  }
}
