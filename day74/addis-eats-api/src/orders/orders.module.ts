import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { InMemoryOrderRepository, ORDER_REPOSITORY } from './order.repository';
import { OrderPolicy } from './order.policy';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({
  imports: [CatalogModule, NotificationsModule],
  controllers: [OrdersController],
  providers: [
    OrdersService,
    OrderPolicy,
    InMemoryOrderRepository,
    { provide: ORDER_REPOSITORY, useExisting: InMemoryOrderRepository },
  ],
  exports: [OrdersService, OrderPolicy],
})
export class OrdersModule {}
