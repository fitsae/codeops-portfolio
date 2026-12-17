import { Injectable } from '@nestjs/common';
import { DISH_SEED } from './dishes.seed';

export interface Dish {
  id: number;
  restaurantId: number;
  name: string;
  priceSantim: number;
}

export const DISH_REPOSITORY = 'DISH_REPOSITORY';

export interface DishRepository {
  findAll(): Promise<Dish[]>;
  findById(id: number): Promise<Dish | undefined>;
  create(input: Omit<Dish, 'id'>): Promise<Dish>;
  update(
    id: number,
    patch: Partial<Pick<Dish, 'name' | 'priceSantim'>>,
  ): Promise<Dish | undefined>;
}

@Injectable()
export class InMemoryDishRepository implements DishRepository {
  private readonly dishes = new Map<number, Dish>(
    DISH_SEED.map((d) => [d.id, { ...d }]),
  );
  private nextId = DISH_SEED.length + 1;

  async findAll(): Promise<Dish[]> {
    return Array.from(this.dishes.values());
  }

  async findById(id: number): Promise<Dish | undefined> {
    return this.dishes.get(id);
  }

  async create(input: Omit<Dish, 'id'>): Promise<Dish> {
    const dish: Dish = { id: this.nextId++, ...input };
    this.dishes.set(dish.id, dish);
    return dish;
  }

  async update(
    id: number,
    patch: Partial<Pick<Dish, 'name' | 'priceSantim'>>,
  ): Promise<Dish | undefined> {
    const existing = this.dishes.get(id);
    if (!existing) return undefined;
    const updated: Dish = { ...existing, ...patch };
    this.dishes.set(id, updated);
    return updated;
  }
}