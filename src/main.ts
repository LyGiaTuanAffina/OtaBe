import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { EventIoAdapter } from './modules/event/event.adapter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );
  app.useWebSocketAdapter(new EventIoAdapter(app)); // cho socket
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
