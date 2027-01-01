import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { OrderPolicy } from './order.policy';
import { ORDER_REPOSITORY } from './order.repository';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { PrismaOrdersRepository } from './prisma-orders.repository';

@Module({
  imports: [CatalogModule, NotificationsModule],
  controllers: [OrdersController],
  providers: [
    OrdersService,
    OrderPolicy,
    PrismaOrdersRepository,
    { provide: ORDER_REPOSITORY, useExisting: PrismaOrdersRepository },
  ],
  exports: [OrdersService, OrderPolicy],
})
export class OrdersModule {}