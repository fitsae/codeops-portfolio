// Typed event contract. Names describe facts that happened, not UI actions.
export const EVENTS = {
  ORDER_STATUS_CHANGED: 'order.status.changed',
  DISH_UPDATED: 'dish.updated',
} as const;

export interface OrderStatusChangedEvent {
  orderId: number;
  from: string;
  to: string;
  customerId: string;
  restaurantId: number;
  courierId?: string;
}

export interface DishUpdatedEvent {
  dishId: number;
  restaurantId: number;
  priceSantim: number;
  available: boolean;
}
