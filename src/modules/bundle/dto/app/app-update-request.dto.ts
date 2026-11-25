import { IsOptional, IsString } from 'class-validator';

export class AppUpdateRequest {
  @IsString()
  @IsOptional()
  description: string | undefined;
}
