import { Controller, Get, Param, Query } from '@nestjs/common';
import { Page } from '../common/pagination/page';
import { Order, Restaurant } from '../orders/order.types';
import { OrdersService } from '../orders/orders.service';
import { FindOrdersQuery } from '../orders/dto/find-orders-query.dto';
import { RestaurantsService } from './restaurants.service';

@Controller('api/restaurants')
export class RestaurantsController {
  constructor(
    private readonly restaurants: RestaurantsService,
    private readonly orders: OrdersService,
  ) {}

  @Get()
  findAll(): Promise<Page<Restaurant>> {
    return Promise.resolve(this.restaurants.findAll());
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Restaurant> {
    return Promise.resolve(this.restaurants.findOne(id));
  }

  @Get(':id/orders')
  ordersOfRestaurant(
    @Param('id') id: string,
    @Query() query: FindOrdersQuery,
  ): Promise<Page<Record<string, unknown>>> {
    return Promise.resolve(this.orders.findByRestaurant(id, query));
  }
}
