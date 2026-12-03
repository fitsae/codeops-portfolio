import { Injectable, NotFoundException } from '@nestjs/common';
import { Page } from '../common/pagination/page';
import { Restaurant } from '../orders/order.types';
import { RESTAURANTS } from './restaurants.data';

@Injectable()
export class RestaurantsService {
  findAll(): Page<Restaurant> {
    const data = Object.values(RESTAURANTS);
    return { data, total: data.length, limit: data.length, offset: 0 };
  }

  findOne(id: string): Restaurant {
    const restaurant = RESTAURANTS[id];
    if (!restaurant) {
      throw new NotFoundException(`restaurant with id "${id}" does not exist`);
    }
    return restaurant;
  }
}
