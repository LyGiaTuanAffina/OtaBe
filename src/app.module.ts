import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BundleModule } from './modules/bundle/bundle.module';
import { JwtModule } from '@nestjs/jwt';
import { AppExceptionsFilter } from './common/filters/exception-filter';
import { CommonModule } from './common/modules/common.module';
import { EventModule } from './modules/event/event.module';

@Module({
  imports: [
    CommonModule,
    BundleModule,
    EventModule,
    ConfigModule.forRoot({ isGlobal: true }),
    JwtModule.registerAsync({
      global: true, // dùng JwtService ở mọi module mà không cần import lại
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
      }),
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST'),
        port: config.get<number>('DB_PORT'),
        username: config.get<string>('DB_USER'),
        password: config.get<string>('DB_PASS'),
        database: config.get<string>('DB_NAME'),
        autoLoadEntities: true, // tự nạp entity đã đăng ký qua forFeature
        synchronize: false,
      }),
    }),
  ],
  providers: [{ provide: APP_FILTER, useClass: AppExceptionsFilter }],
})
export class AppModule {}
