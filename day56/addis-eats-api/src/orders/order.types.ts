import { OrderStatus } from './order-status.enum';

export interface Dish {
  id: string;
  name: string;
  priceSantim: number;
  available: boolean;
}

export interface Restaurant {
  id: string;
  name: string;
  open: boolean;
  dishes: Record<string, Dish>;
}

export interface OrderLine {
  dishId: string;
  quantity: number;
  unitPriceSantim: number;
}

export interface Order {
  id: string;
  restaurantId: string;
  customerPhone: string;
  area: string;
  lines: OrderLine[];
  subtotalSantim: number;
  tipSantim: number;
  totalSantim: number;
  status: OrderStatus;
  createdAt: string;
}
