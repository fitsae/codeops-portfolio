import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { AppThrottlerGuard } from './common/guards/app-throttler.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { TimeoutInterceptor } from './common/interceptors/timeout.interceptor';
import { ImagesModule } from './images/images.module';
import { loggerOptions } from './logger.config';
import { NotificationsModule } from './notifications/notifications.module';
import { OrderPolicyGuard } from './orders/order-policy.guard';
import { OrdersModule } from './orders/orders.module';
import { ProbeModule } from './probe/probe.module';
import { RestaurantsModule } from './restaurants/restaurants.module';
import { DishesModule } from './dishes/dishes.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    LoggerModule.forRoot(loggerOptions()),
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60000, limit: 300 }]),
    AuthModule,
    NotificationsModule,
    OrdersModule,
    ImagesModule,
    RestaurantsModule,
    DishesModule,
    ProbeModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: AppThrottlerGuard }, // 0. limit first, so bad tokens count too
    { provide: APP_GUARD, useClass: JwtAuthGuard }, // 1. who is calling
    { provide: APP_GUARD, useClass: RolesGuard }, // 2. does the role allow this route
    { provide: APP_GUARD, useClass: OrderPolicyGuard }, // 3. may this caller act on this order
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
