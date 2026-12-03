import { Module } from '@nestjs/common';
import { OrdersModule } from './orders/orders.module';
import { RestaurantsModule } from './restaurants/restaurants.module';

@Module({
  imports: [OrdersModule, RestaurantsModule],
})
export class AppModule {}
