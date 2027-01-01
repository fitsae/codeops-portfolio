export const ORDER_STATUSES = [
  'PENDING',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderLine {
  dishId: number;
  quantity: number;
  unitPriceSantim: number;
}

export interface Order {
  id: number;
  customerId: string;
  restaurantId: number;
  courierId?: string;
  status: OrderStatus;
  totalSantim: number;
  lines: OrderLine[];
}