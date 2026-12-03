import { OrderStatus } from './order-status.enum';
import { Order } from './order.types';

/**
 * Fourteen seed orders, spread across:
 *   4 areas   — Bole, Yeka, Kirkos, Arada
 *   3 restaurants — r-1, r-2, r-3
 *   6 statuses — PENDING, CONFIRMED, PREPARING, READY, DELIVERED, CANCELLED
 *
 * Distribution was chosen so that:
 *   - a `?status=PENDING` filter returns 4, not "everything"
 *   - a `?area=Bole` filter returns 4, not "everything"
 *   - a `?status=PENDING&area=Bole` returns 1, not 4
 *   - page 1 (limit=5) and page 2 (offset=5) contain different records
 *   - a `/restaurants/r-1/orders` call returns 5, not 14
 */
export const SEED_ORDERS: Order[] = [
  // ---- r-1: Habesha Kitchen (5 orders) ----
  {
    id: 'o-1',
    restaurantId: 'r-1',
    customerPhone: '0911111111',
    area: 'Bole',
    lines: [{ dishId: 'd-1', quantity: 1, unitPriceSantim: 45000 }],
    subtotalSantim: 45000,
    tipSantim: 0,
    totalSantim: 45000,
    status: OrderStatus.PENDING,
    createdAt: '2026-11-15T08:15:00.000Z',
  },
  {
    id: 'o-2',
    restaurantId: 'r-1',
    customerPhone: '0911111112',
    area: 'Yeka',
    lines: [{ dishId: 'd-2', quantity: 2, unitPriceSantim: 32000 }],
    subtotalSantim: 64000,
    tipSantim: 5000,
    totalSantim: 69000,
    status: OrderStatus.PENDING,
    createdAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'o-3',
    restaurantId: 'r-1',
    customerPhone: '0911111113',
    area: 'Kirkos',
    lines: [{ dishId: 'd-1', quantity: 1, unitPriceSantim: 45000 }],
    subtotalSantim: 45000,
    tipSantim: 0,
    totalSantim: 45000,
    status: OrderStatus.CONFIRMED,
    createdAt: '2026-11-14T18:30:00.000Z',
  },
  {
    id: 'o-4',
    restaurantId: 'r-1',
    customerPhone: '0911111114',
    area: 'Bole',
    lines: [{ dishId: 'd-2', quantity: 1, unitPriceSantim: 32000 }],
    subtotalSantim: 32000,
    tipSantim: 3000,
    totalSantim: 35000,
    status: OrderStatus.DELIVERED,
    createdAt: '2026-11-13T12:00:00.000Z',
  },
  {
    id: 'o-5',
    restaurantId: 'r-1',
    customerPhone: '0911111115',
    area: 'Arada',
    lines: [
      { dishId: 'd-1', quantity: 1, unitPriceSantim: 45000 },
      { dishId: 'd-2', quantity: 1, unitPriceSantim: 32000 },
    ],
    subtotalSantim: 77000,
    tipSantim: 0,
    totalSantim: 77000,
    status: OrderStatus.PREPARING,
    createdAt: '2026-11-15T10:45:00.000Z',
  },

  // ---- r-2: Closed Shop (5 orders, historical) ----
  {
    id: 'o-6',
    restaurantId: 'r-2',
    customerPhone: '0912222221',
    area: 'Yeka',
    lines: [{ dishId: 'd-9', quantity: 1, unitPriceSantim: 20000 }],
    subtotalSantim: 20000,
    tipSantim: 0,
    totalSantim: 20000,
    status: OrderStatus.PENDING,
    createdAt: '2026-11-15T07:30:00.000Z',
  },
  {
    id: 'o-7',
    restaurantId: 'r-2',
    customerPhone: '0912222222',
    area: 'Arada',
    lines: [{ dishId: 'd-9', quantity: 3, unitPriceSantim: 20000 }],
    subtotalSantim: 60000,
    tipSantim: 2000,
    totalSantim: 62000,
    status: OrderStatus.CONFIRMED,
    createdAt: '2026-11-14T20:15:00.000Z',
  },
  {
    id: 'o-8',
    restaurantId: 'r-2',
    customerPhone: '0912222223',
    area: 'Kirkos',
    lines: [{ dishId: 'd-9', quantity: 2, unitPriceSantim: 20000 }],
    subtotalSantim: 40000,
    tipSantim: 0,
    totalSantim: 40000,
    status: OrderStatus.PREPARING,
    createdAt: '2026-11-15T11:00:00.000Z',
  },
  {
    id: 'o-9',
    restaurantId: 'r-2',
    customerPhone: '0912222224',
    area: 'Bole',
    lines: [{ dishId: 'd-9', quantity: 1, unitPriceSantim: 20000 }],
    subtotalSantim: 20000,
    tipSantim: 1000,
    totalSantim: 21000,
    status: OrderStatus.READY,
    createdAt: '2026-11-15T12:30:00.000Z',
  },
  {
    id: 'o-10',
    restaurantId: 'r-2',
    customerPhone: '0912222225',
    area: 'Yeka',
    lines: [{ dishId: 'd-9', quantity: 4, unitPriceSantim: 20000 }],
    subtotalSantim: 80000,
    tipSantim: 0,
    totalSantim: 80000,
    status: OrderStatus.DELIVERED,
    createdAt: '2026-11-12T16:00:00.000Z',
  },

  // ---- r-3: Addis Fusion (4 orders) ----
  {
    id: 'o-11',
    restaurantId: 'r-3',
    customerPhone: '0913333331',
    area: 'Arada',
    lines: [{ dishId: 'd-10', quantity: 1, unitPriceSantim: 28000 }],
    subtotalSantim: 28000,
    tipSantim: 0,
    totalSantim: 28000,
    status: OrderStatus.PENDING,
    createdAt: '2026-11-15T13:15:00.000Z',
  },
  {
    id: 'o-12',
    restaurantId: 'r-3',
    customerPhone: '0913333332',
    area: 'Bole',
    lines: [{ dishId: 'd-11', quantity: 1, unitPriceSantim: 35000 }],
    subtotalSantim: 35000,
    tipSantim: 0,
    totalSantim: 35000,
    status: OrderStatus.CANCELLED,
    createdAt: '2026-11-13T09:45:00.000Z',
  },
  {
    id: 'o-13',
    restaurantId: 'r-3',
    customerPhone: '0913333333',
    area: 'Kirkos',
    lines: [
      { dishId: 'd-10', quantity: 1, unitPriceSantim: 28000 },
      { dishId: 'd-11', quantity: 1, unitPriceSantim: 35000 },
    ],
    subtotalSantim: 63000,
    tipSantim: 3000,
    totalSantim: 66000,
    status: OrderStatus.PREPARING,
    createdAt: '2026-11-15T14:00:00.000Z',
  },
  {
    id: 'o-14',
    restaurantId: 'r-3',
    customerPhone: '0913333334',
    area: 'Yeka',
    lines: [{ dishId: 'd-12', quantity: 1, unitPriceSantim: 40000 }],
    subtotalSantim: 40000,
    tipSantim: 0,
    totalSantim: 40000,
    status: OrderStatus.READY,
    createdAt: '2026-11-15T15:30:00.000Z',
  },
];
