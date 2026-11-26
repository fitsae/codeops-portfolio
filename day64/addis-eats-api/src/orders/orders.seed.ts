import { Order } from './order';

export const ORDER_SEED: Order[] = [
  {
    id: 1,
    customerId: 'u-1',
    restaurantId: 1,
    status: 'PENDING',
    totalSantim: 450,
  },
  {
    id: 2,
    customerId: 'u-1',
    restaurantId: 2,
    courierId: 'u-3',
    status: 'DELIVERED',
    totalSantim: 900,
  },
  {
    id: 3,
    customerId: 'u-2',
    restaurantId: 1,
    status: 'PREPARING',
    totalSantim: 600,
  },
  {
    id: 4,
    customerId: 'u-2',
    restaurantId: 1,
    status: 'PENDING',
    totalSantim: 300,
  },
  {
    id: 5,
    customerId: 'u-2',
    restaurantId: 3,
    courierId: 'u-3',
    status: 'OUT_FOR_DELIVERY',
    totalSantim: 750,
  },
  {
    id: 6,
    customerId: 'u-1',
    restaurantId: 2,
    status: 'CANCELLED',
    totalSantim: 500,
  },
];
