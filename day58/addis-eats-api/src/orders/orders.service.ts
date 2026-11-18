import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { ALLOWED_TRANSITIONS, OrderStatus } from './order-status.enum';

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
  lines: OrderLine[];
  subtotalSantim: number;
  tipSantim: number;
  totalSantim: number;
  status: OrderStatus;
  createdAt: string;
}

@Injectable()
export class OrdersService {
  // In-memory for the exercise
  private readonly restaurants: Record<string, Restaurant> = {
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
        'd-2': {
          id: 'd-2',
          name: 'Kitfo',
          priceSantim: 32000,
          available: true,
        },
        'd-3': {
          id: 'd-3',
          name: 'Tibs',
          priceSantim: 60000,
          available: false,
        },
      },
    },
    'r-2': {
      id: 'r-2',
      name: 'Closed Shop',
      open: false,
      dishes: {
        'd-9': {
          id: 'd-9',
          name: 'Shiro',
          priceSantim: 20000,
          available: true,
        },
      },
    },
  };

  private readonly orders: Order[] = [];

  create(dto: CreateOrderDto, forceError?: string): Order {
    // =================================================================
    // Guard order is deliberate. Never reorder without reading the
    // reasoning:
    //   1. existence      — is the thing there at all?
    //   2. state          — is the thing allowed to work right now?
    //   3. relationship   — do the parts belong together?
    //   4. work           — compute, mutate, persist
    // =================================================================

    // ---- 1. EXISTENCE ----
    const restaurant = this.restaurants[dto.restaurantId];
    if (!restaurant) {
      throw new NotFoundException(
        `restaurant with id "${dto.restaurantId}" does not exist`,
      );
    }

    for (const line of dto.lines) {
      if (!restaurant.dishes[line.dishId]) {
        throw new NotFoundException(
          `dish with id "${line.dishId}" does not exist at restaurant "${restaurant.name}"`,
        );
      }
    }

    // ---- 2. STATE ----
    if (!restaurant.open) {
      throw new ConflictException(
        `restaurant "${restaurant.name}" is currently closed`,
      );
    }

    for (const line of dto.lines) {
      const dish = restaurant.dishes[line.dishId];
      if (!dish.available) {
        throw new ConflictException(
          `dish "${dish.id}" is currently unavailable`,
        );
      }
    }

    // ---- 3. RELATIONSHIP ----
    // Because dishes are stored under the restaurant, the existence
    // check above already enforces that each dish belongs to this
    // restaurant. In a DB schema this would be a separate FK check
    // (`WHERE dish.restaurantId = dto.restaurantId`). Kept as a
    // no-op here for structural parity with the DB version.

    // ---- 4. WORK ----
    if (forceError === 'type') {
      // Deliberate crash — exercises the 500 path in the filter.
      // Without AllExceptionsFilter this would leak a full stack
      // trace including file paths and line numbers.
      (null as unknown as { boom: () => void }).boom();
    }

    // Server computes every money field. Client-sent values are ignored.
    let subtotalSantim = 0;
    const orderLines: OrderLine[] = dto.lines.map((line) => {
      const dish = restaurant.dishes[line.dishId];
      subtotalSantim += dish.priceSantim * line.quantity;
      return {
        dishId: dish.id,
        quantity: line.quantity,
        unitPriceSantim: dish.priceSantim,
      };
    });

    const tipSantim = dto.tipSantim ?? 0;
    const totalSantim = subtotalSantim + tipSantim;

    const order: Order = {
      id: `o-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      restaurantId: dto.restaurantId,
      customerPhone: dto.customerPhone,
      lines: orderLines,
      subtotalSantim,
      tipSantim,
      totalSantim,
      status: OrderStatus.PENDING,
      createdAt: new Date().toISOString(),
    };

    this.orders.push(order);
    return order;
  }

  transition(orderId: string, next: OrderStatus): Order {
    const order = this.orders.find((o) => o.id === orderId);
    if (!order) {
      throw new NotFoundException(`order "${orderId}" does not exist`);
    }

    const allowed = ALLOWED_TRANSITIONS[order.status];
    if (!allowed.includes(next)) {
      const allowedText = allowed.length
        ? allowed.join(', ')
        : 'none — this is a terminal state';
      throw new ConflictException(
        `cannot transition from ${order.status} to ${next}. Allowed: ${allowedText}`,
      );
    }

    order.status = next;
    return order;
  }

  findAll(): Order[] {
    return this.orders;
  }
}
