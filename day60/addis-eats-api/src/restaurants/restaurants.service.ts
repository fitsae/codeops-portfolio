import { Injectable, NotFoundException } from '@nestjs/common';
import { DishesService } from '../dishes/dishes.service';

export interface Restaurant {
  id: number;
  name: string;
  city: string;
  cuisine: string;
  isOpen: boolean;
}

const RESTAURANTS: Restaurant[] = [
  {
    id: 1,
    name: 'Habesha Kitchen',
    city: 'Addis Ababa',
    cuisine: 'Traditional',
    isOpen: true,
  },
  {
    id: 2,
    name: 'Injera House',
    city: 'Addis Ababa',
    cuisine: 'Vegetarian',
    isOpen: true,
  },
  {
    id: 3,
    name: 'Lalibela Grill',
    city: 'Bahir Dar',
    cuisine: 'Grill',
    isOpen: false,
  },
];

@Injectable()
export class RestaurantsService {
  constructor(private readonly dishesService: DishesService) {}

  findAll(): Restaurant[] {
    return RESTAURANTS;
  }

  findOne(id: number): Restaurant {
    const restaurant = RESTAURANTS.find((r) => r.id === id);
    if (!restaurant) {
      throw new NotFoundException(`Restaurant with id ${id} not found`);
    }
    return restaurant;
  }

  findDishes(restaurantId: number) {
    this.findOne(restaurantId);
    return this.dishesService
      .findAll()
      .filter((d) => d.restaurantId === restaurantId);
  }
}
