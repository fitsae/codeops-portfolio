import { Order } from './order';

// Same ids and owners as prisma/seed.ts. Used only by the in-memory repository, which is kept but not provided.
export const ORDER_SEED: Order[] = [
  { id: 1, customerId: 'u-1', restaurantId: 1, status: 'PENDING', totalSantim: 45000,
    lines: [{ dishId: 1, quantity: 1, unitPriceSantim: 45000 }] },
  { id: 2, customerId: 'u-1', restaurantId: 2, courierId: 'u-3', status: 'DELIVERED', totalSantim: 42000,
    lines: [{ dishId: 3, quantity: 1, unitPriceSantim: 42000 }] },
  { id: 3, customerId: 'u-2', restaurantId: 1, status: 'PREPARING', totalSantim: 38000,
    lines: [{ dishId: 2, quantity: 1, unitPriceSantim: 38000 }] },
  { id: 4, customerId: 'u-2', restaurantId: 1, status: 'PENDING', totalSantim: 45000,
    lines: [{ dishId: 1, quantity: 1, unitPriceSantim: 45000 }] },
  { id: 5, customerId: 'u-2', restaurantId: 3, courierId: 'u-3', status: 'OUT_FOR_DELIVERY', totalSantim: 25000,
    lines: [{ dishId: 5, quantity: 1, unitPriceSantim: 25000 }] },
  { id: 6, customerId: 'u-1', restaurantId: 2, status: 'CANCELLED', totalSantim: 55000,
    lines: [{ dishId: 4, quantity: 1, unitPriceSantim: 55000 }] },
];