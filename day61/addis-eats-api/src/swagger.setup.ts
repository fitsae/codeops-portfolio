import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { writeFileSync } from 'node:fs';

export function setupSwagger(app: INestApplication): void {
  if (process.env.NODE_ENV === 'production') {
    return; // /docs is not mounted in production
  }

  const config = new DocumentBuilder()
    .setTitle('Addis Eats API')
    .setDescription(
      'Restaurants, dishes and orders for Addis Eats. Register, then log in at /auth/login, ' +
        'copy accessToken, click Authorize and paste it. Access tokens last 15 minutes.',
    )
    .setVersion('1')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'bearer',
    )
    .addTag('auth', 'Register, log in, refresh tokens, read the current user')
    .addTag('probe', 'Diagnostic endpoints used for the Day 59 to 61 checks')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });
  writeFileSync('openapi.json', JSON.stringify(document, null, 2));
}
