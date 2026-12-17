import { Injectable } from '@nestjs/common';
import { DISH_SEED } from './dishes.seed';

export interface Dish {
  id: number;
  restaurantId: number;
  name: string;
  priceSantim: number;
  available: boolean;
}

export const DISH_REPOSITORY = 'DISH_REPOSITORY';

export interface DishRepository {
  findAll(): Promise<Dish[]>;
  findById(id: number): Promise<Dish | undefined>;
  create(input: Omit<Dish, 'id'>): Promise<Dish>;
  save(dish: Dish): Promise<Dish>;
}

@Injectable()
export class InMemoryDishRepository implements DishRepository {
  private readonly dishes = new Map<number, Dish>(
    DISH_SEED.map((d) => [d.id, { ...d, available: d.available ?? true }]),
  );
  private nextId = DISH_SEED.length + 1;

  async findAll(): Promise<Dish[]> {
    return Array.from(this.dishes.values());
  }

  async findById(id: number): Promise<Dish | undefined> {
    return this.dishes.get(id);
  }

  async create(input: Omit<Dish, 'id'>): Promise<Dish> {
    const dish: Dish = {
      id: this.nextId++,
      ...input,
      available: input.available ?? true,
    };
    this.dishes.set(dish.id, dish);
    return dish;
  }

  async save(dish: Dish): Promise<Dish> {
    this.dishes.set(dish.id, dish);
    return dish;
  }
}
