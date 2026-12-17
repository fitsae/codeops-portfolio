import type { Dish } from './dishes.repository';

// Eight dishes across the four restaurants in CatalogRepository.
export const DISH_SEED: Array<
  Omit<Dish, 'available'> & { available?: boolean }
> = [
  { id: 1, restaurantId: 1, name: 'Doro Wat', priceSantim: 45000 },
  { id: 2, restaurantId: 1, name: 'Injera Platter', priceSantim: 38000 },
  { id: 3, restaurantId: 2, name: 'Tibs', priceSantim: 42000 },
  { id: 4, restaurantId: 2, name: 'Kitfo', priceSantim: 55000 },
  { id: 5, restaurantId: 3, name: 'Shiro', priceSantim: 25000 },
  { id: 6, restaurantId: 3, name: 'Fresh Juice', priceSantim: 15000 },
  { id: 7, restaurantId: 4, name: 'Sambusa', priceSantim: 12000 },
  { id: 8, restaurantId: 4, name: 'Chicken Sandwich', priceSantim: 30000 },
];
