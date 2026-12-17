import type { OrderStatus } from './order';

export const ORDER_EVENTS = {
  PLACED: 'order.placed',
  STATUS_CHANGED: 'order.status_changed',
} as const;

export interface OrderPlaced {
  orderId: number;
  customerId: string;
  restaurantId: number;
  totalSantim: number;
  placedAt: string;
}

export interface OrderStatusChanged {
  orderId: number;
  customerId: string;
  restaurantId: number;
  courierId?: string;
  previousStatus: OrderStatus;
  status: OrderStatus;
  changedAt: string;
}
