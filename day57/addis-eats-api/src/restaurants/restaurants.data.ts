import { Restaurant } from '../orders/order.types';

/**
 * Single source of truth for restaurant data.
 * OrdersService needs this for create() validation.
 * RestaurantsService needs it for GET /api/v1/restaurants.
 */
export const RESTAURANTS: Record<string, Restaurant> = {
  'r-1': {
    id: 'r-1',
    name: 'Habesha Kitchen',
    open: true,
    dishes: {
      'd-1': {
        id: 'd-1',
        name: 'Doro Wat',
        priceSantim: 45000,
        available: true,
      },
      'd-2': { id: 'd-2', name: 'Kitfo', priceSantim: 32000, available: true },
      'd-3': { id: 'd-3', name: 'Tibs', priceSantim: 60000, available: false },
    },
  },
  'r-2': {
    id: 'r-2',
    name: 'Closed Shop',
    open: false,
    dishes: {
      'd-9': { id: 'd-9', name: 'Shiro', priceSantim: 20000, available: true },
    },
  },
  'r-3': {
    id: 'r-3',
    name: 'Addis Fusion',
    open: true,
    dishes: {
      'd-10': {
        id: 'd-10',
        name: 'Pasta',
        priceSantim: 28000,
        available: true,
      },
      'd-11': {
        id: 'd-11',
        name: 'Burger',
        priceSantim: 35000,
        available: true,
      },
      'd-12': {
        id: 'd-12',
        name: 'Pizza',
        priceSantim: 40000,
        available: true,
      },
    },
  },
};
