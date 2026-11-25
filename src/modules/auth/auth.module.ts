import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from '../../common/modules/common.module';
import { Admin } from '../../entities/Admin';
import { NativeVersion } from '../../entities/NativeVersion';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AdminAuthGuard } from './guards/admin-auth.guard';
import { AppAuthGuard } from './guards/app-auth.guard';
import { AuthTokenService } from './token/auth-token.service';
import { CreateUserQueueService } from './services/create-user-queue.service';

@Module({
  imports: [TypeOrmModule.forFeature([NativeVersion, Admin]), CommonModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthTokenService,
    AdminAuthGuard,
    AppAuthGuard,
    CreateUserQueueService,
  ],
  exports: [
    AdminAuthGuard,
    AppAuthGuard,
    AuthTokenService,
    CreateUserQueueService,
  ],
})
export class AuthModule {}
