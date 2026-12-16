import { Injectable, NotFoundException } from '@nestjs/common';

export type TargetKind = 'restaurant' | 'dish';

export interface ImageTarget {
  kind: TargetKind;
  id: number;
  restaurantId: number;
  imageKey?: string;
  thumbKey?: string;
}

export interface RestaurantInfo {
  id: number;
  name: string;
}

export interface DishInfo {
  id: number;
  restaurantId: number;
  name: string;
  priceSantim: number;
}

// Stand-in for the Day 55 and 56 data. Replace with those repositories once they exist.
@Injectable()
export class CatalogRepository {
  private readonly targets = new Map<string, ImageTarget>();

  private readonly restaurants = new Map<number, RestaurantInfo>([
    [1, { id: 1, name: 'Habesha Kitchen' }],
    [2, { id: 2, name: 'Bole Grill' }],
    [3, { id: 3, name: 'Kirkos Cafe' }],
    [4, { id: 4, name: 'Yeka Bites' }],
  ]);

  private readonly dishes = new Map<number, DishInfo>([
    [1, { id: 1, restaurantId: 1, name: 'Doro Wat', priceSantim: 45000 }],
    [2, { id: 2, restaurantId: 1, name: 'Injera Platter', priceSantim: 38000 }],
    [3, { id: 3, restaurantId: 2, name: 'Tibs', priceSantim: 42000 }],
    [4, { id: 4, restaurantId: 2, name: 'Kitfo', priceSantim: 55000 }],
    [5, { id: 5, restaurantId: 3, name: 'Shiro', priceSantim: 25000 }],
    [6, { id: 6, restaurantId: 3, name: 'Fresh Juice', priceSantim: 15000 }],
    [7, { id: 7, restaurantId: 4, name: 'Sambusa', priceSantim: 12000 }],
    [
      8,
      { id: 8, restaurantId: 4, name: 'Chicken Sandwich', priceSantim: 30000 },
    ],
  ]);

  constructor() {
    for (const restaurant of this.restaurants.values()) {
      this.targets.set(`restaurant:${restaurant.id}`, {
        kind: 'restaurant',
        id: restaurant.id,
        restaurantId: restaurant.id,
      });
    }
    for (const dish of this.dishes.values()) {
      this.targets.set(`dish:${dish.id}`, {
        kind: 'dish',
        id: dish.id,
        restaurantId: dish.restaurantId,
      });
    }
  }

  find(kind: TargetKind, id: number): ImageTarget | undefined {
    return this.targets.get(`${kind}:${id}`);
  }

  restaurant(id: number): RestaurantInfo | undefined {
    return this.restaurants.get(id);
  }

  allRestaurants(): RestaurantInfo[] {
    return Array.from(this.restaurants.values());
  }

  dish(id: number): DishInfo | undefined {
    return this.dishes.get(id);
  }

  // Returns the previous keys so the caller can delete those files after a successful write.
  async setImages(
    kind: TargetKind,
    id: number,
    keys: { imageKey: string; thumbKey: string },
  ): Promise<{ imageKey?: string; thumbKey?: string }> {
    const target = this.find(kind, id);
    if (!target) {
      throw new NotFoundException(`${kind} not found`);
    }
    const previous = { imageKey: target.imageKey, thumbKey: target.thumbKey };
    target.imageKey = keys.imageKey;
    target.thumbKey = keys.thumbKey;
    return previous;
  }
}
