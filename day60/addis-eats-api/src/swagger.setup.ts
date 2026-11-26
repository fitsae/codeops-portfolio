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
      'Restaurants, dishes and orders for Addis Eats. Every call needs an x-api-key header. ' +
        'Click Authorize, enter the key, then use Try it out.',
    )
    .setVersion('1')
    .addApiKey({ type: 'apiKey', name: 'x-api-key', in: 'header' }, 'api-key')
    .addTag(
      'probe',
      'Diagnostic endpoints used for the Day 59 and Day 60 checks',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);
  writeFileSync('openapi.json', JSON.stringify(document, null, 2));
}
