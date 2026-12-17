import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Addis Eats API')
    .setDescription(
      'Restaurant ordering API: auth, restaurants, dishes, orders, images, support, notifications, jobs and WebSocket events.',
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'bearer',
    )
    .addTag('auth', 'Registration, login, refresh, profile, logout')
    .addTag('restaurants', 'Restaurants and menus')
    .addTag('dishes', 'Dish catalogue and editing')
    .addTag('orders', 'Order placement, visibility, status and cancellation')
    .addTag('images', 'Restaurant and dish image uploads')
    .addTag('support', 'Support messages and triage')
    .addTag('notifications', 'Development mail outbox')
    .addTag('maintenance', 'Maintenance jobs')
    .addTag('probe', 'Health and probe routes')
    .addTag('monitoring', 'Runtime monitoring')
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    deepScanRoutes: true,
  });

  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
    },
    customSiteTitle: 'Addis Eats API docs',
  });

  return document;
}
