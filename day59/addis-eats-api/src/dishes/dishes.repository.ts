import { Injectable } from '@nestjs/common';
import { DISH_SEED } from './dishes.seed';

export interface Dish {
  id: number;
  name: string;
  priceEtb: number;
  category: string;
  restaurantId: number;
  available: boolean;
}

@Injectable()
export class DishesRepository {
  private dishes: Dish[] = DISH_SEED.map((d, i) => ({ id: i + 1, ...d }));
  private nextId = this.dishes.length + 1;

  findAll(): Dish[] {
    return [...this.dishes];
  }

  findById(id: number): Dish | undefined {
    return this.dishes.find((d) => d.id === id);
  }

  create(data: Omit<Dish, 'id'>): Dish {
    const dish: Dish = { id: this.nextId++, ...data };
    this.dishes.push(dish);
    return dish;
  }
}
