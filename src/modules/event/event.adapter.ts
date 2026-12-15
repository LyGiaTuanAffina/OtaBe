import { IoAdapter } from '@nestjs/platform-socket.io';
import { INestApplicationContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ServerOptions } from 'socket.io';

export class EventIoAdapter extends IoAdapter {
  constructor(private app: INestApplicationContext) {
    super(app);
  }

  createIOServer(port: number, options?: ServerOptions) {
    const config = this.app.get(ConfigService);
    const origins = config.get<string>('CORS_ORIGINS', '').split(',');

    return super.createIOServer(port, {
      ...options,
      cors: { origin: origins, credentials: true },
    } as ServerOptions);
  }
}
