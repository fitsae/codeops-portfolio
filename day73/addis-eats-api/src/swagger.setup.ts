import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { writeFileSync } from 'node:fs';
import { config } from './config/config';

export function setupSwagger(app: INestApplication): void {
  if (config.NODE_ENV === 'production') {
    return; // /docs is not mounted in production
  }

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Addis Eats API')
      .setDescription(
        'Restaurants, dishes, orders, images and support for Addis Eats. ' +
          'Register, then log in at /auth/login, copy accessToken, click Authorize and paste it. ' +
          'Access tokens last 15 minutes.',
      )
      .setVersion('1')
      .addBearerAuth(
        { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        'bearer',
      )
      .addTag('auth', 'Register, log in, refresh tokens, read the current user')
      .addTag('restaurants', 'Restaurants (public)')
      .addTag('dishes', 'Dishes (public read, owner or staff write)')
      .addTag('orders', 'Orders, filtered by role')
      .addTag('images', 'Restaurant and dish images')
      .addTag('support', 'Support messages and triage')
      .addTag('maintenance', 'Staff-only maintenance')
      .addTag('dev', 'Development-only helpers')
      .addTag('probe', 'Diagnostic endpoints')
      .build(),
  );

  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });
  writeFileSync('openapi.json', JSON.stringify(document, null, 2));
}
