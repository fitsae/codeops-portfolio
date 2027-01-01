import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/jwt.strategy';
import type { Dish } from './dishes.repository';

// Staff may edit any dish. A restaurant account may edit only dishes of its own restaurant.
@Injectable()
export class DishPolicy {
  can(user: AuthUser, dish: Dish): boolean {
    if (user.roles.includes('staff')) return true;
    return (
      user.roles.includes('restaurant') &&
      user.restaurantId === dish.restaurantId
    );
  }
}
