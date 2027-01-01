import { Injectable, NotFoundException } from '@nestjs/common';
import {
  CatalogRepository,
  type RestaurantInfo,
} from '../catalog/catalog.repository';

@Injectable()
export class RestaurantsService {
  constructor(private readonly catalog: CatalogRepository) {}

  findAll(): RestaurantInfo[] {
    return this.catalog.allRestaurants();
  }

  findOne(id: number): RestaurantInfo {
    const restaurant = this.catalog.restaurant(id);
    if (!restaurant) {
      throw new NotFoundException(`Restaurant ${id} not found`);
    }
    return restaurant;
  }
}
