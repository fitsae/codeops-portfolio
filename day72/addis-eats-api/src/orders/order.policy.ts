import { AuthUser } from '../auth/jwt.strategy';
import { Order, OrderStatus } from './order';

export type OrderAction = 'read' | 'cancel' | 'updateStatus';

export function assertNever(value: never): never {
  throw new Error(`Unhandled order action: ${String(value)}`);
}

const COURIER_NEXT: readonly OrderStatus[] = ['OUT_FOR_DELIVERY', 'DELIVERED'];
const RESTAURANT_NEXT: readonly OrderStatus[] = ['PREPARING'];

export class OrderPolicy {
  can(
    user: AuthUser,
    order: Order,
    action: OrderAction,
    nextStatus?: OrderStatus,
  ): boolean {
    // Staff bypass every rule.
    if (user.roles.includes('staff')) {
      return true;
    }

    const isCustomer =
      user.roles.includes('customer') && order.customerId === user.id;
    const isCourier =
      user.roles.includes('courier') && order.courierId === user.id;
    const isRestaurant =
      user.roles.includes('restaurant') &&
      user.restaurantId !== undefined &&
      order.restaurantId === user.restaurantId;

    switch (action) {
      case 'read':
        return isCustomer || isCourier || isRestaurant; // rules 1, 3, 5
      case 'cancel':
        return isCustomer && order.status === 'PENDING'; // rule 2
      case 'updateStatus':
        if (nextStatus === undefined) {
          return false;
        }
        if (isCourier) {
          return COURIER_NEXT.includes(nextStatus); // rule 4
        }
        if (isRestaurant) {
          return RESTAURANT_NEXT.includes(nextStatus); // rule 6
        }
        return false;
      default:
        // Adding an action to OrderAction fails here at compile time until it is handled above.
        return assertNever(action);
    }
  }
}
