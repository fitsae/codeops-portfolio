import { Controller, Get, Param, Query } from '@nestjs/common';
import { Page } from '../common/pagination/page';
import { Order } from '../orders/order.types';
import { OrdersService } from '../orders/orders.service';
import { FindOrdersQuery } from '../orders/dto/find-orders-query.dto';

@Controller('api/restaurants')
export class RestaurantsController {
  constructor(private readonly orders: OrdersService) {}

  /**
   * GET /api/restaurants/:id/orders
   *
   * Nested collection. Parent existence must be checked BEFORE the
   * filter runs — otherwise an unknown restaurant silently returns
   * `{ data: [], total: 0, ... }`, which looks like "the restaurant
   * exists but has no orders". The service throws 404 for that
   * instead, so the caller learns the real problem.
   */
  @Get(':id/orders')
  ordersOfRestaurant(
    @Param('id') id: string,
    @Query() query: FindOrdersQuery,
  ): Promise<Page<Order>> {
    return Promise.resolve(this.orders.findByRestaurant(id, query));
  }
}
