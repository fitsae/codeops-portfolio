import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true, // unknown fields → 400
      transform: true,
      stopAtFirstError: false, // collect ALL errors, not just the first
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());

  await app.listen(3000);
  console.log('API listening on http://localhost:3000');
}
bootstrap();
