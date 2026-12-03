import type { Dish } from './dishes.repository';

export const DISH_SEED: Omit<Dish, 'id'>[] = [
  {
    name: 'Doro Wat',
    priceEtb: 350,
    category: 'Main',
    restaurantId: 1,
    available: true,
  },
  {
    name: 'Kitfo',
    priceEtb: 300,
    category: 'Main',
    restaurantId: 1,
    available: true,
  },
  {
    name: 'Shiro',
    priceEtb: 180,
    category: 'Main',
    restaurantId: 2,
    available: true,
  },
  {
    name: 'Beyayenetu',
    priceEtb: 250,
    category: 'Combo',
    restaurantId: 2,
    available: true,
  },
  {
    name: 'Tibs',
    priceEtb: 280,
    category: 'Main',
    restaurantId: 3,
    available: false,
  },
  {
    name: 'Fasting Combo',
    priceEtb: 220,
    category: 'Combo',
    restaurantId: 3,
    available: true,
  },
];
