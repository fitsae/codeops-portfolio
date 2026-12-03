import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Page } from '../common/pagination/page';
import { CreateOrderDto } from './dto/create-order.dto';
import { FindOrdersQuery } from './dto/find-orders-query.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { ALLOWED_TRANSITIONS, OrderStatus } from './order-status.enum';
import { Order, OrderLine, Restaurant } from './order.types';
import { SEED_ORDERS } from './orders.seed';

@Injectable()
export class OrdersService {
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
    'r-3': {
      id: 'r-3',
      name: 'Addis Fusion',
      open: true,
      dishes: {
        'd-10': {
          id: 'd-10',
          name: 'Pasta',
          priceSantim: 28000,
          available: true,
        },
        'd-11': {
          id: 'd-11',
          name: 'Burger',
          priceSantim: 35000,
          available: true,
        },
        'd-12': {
          id: 'd-12',
          name: 'Pizza',
          priceSantim: 40000,
          available: true,
        },
      },
    },
  };

  private readonly orders: Order[] = [...SEED_ORDERS];

  // ===================================================================
  // COLLECTION ENDPOINTS — every one returns Page<Order>
  // ===================================================================

  findAll(query: FindOrdersQuery): Page<Order> {
    const filtered = this.applyFilters(this.orders, query);
    const sorted = this.applySort(filtered, query.sort);
    return this.paginate(sorted, query.limit, query.offset);
  }

  findPending(query: FindOrdersQuery): Page<Order> {
    // Status is forced to PENDING regardless of what the client sent.
    // The endpoint's name is the contract; a stray `?status=DELIVERED`
    // should not quietly change its meaning.
    const pending = this.orders.filter((o) => o.status === OrderStatus.PENDING);
    const filtered = this.applyAreaFilter(pending, query.area);
    const sorted = this.applySort(filtered, query.sort);
    return this.paginate(sorted, query.limit, query.offset);
  }

  findByRestaurant(restaurantId: string, query: FindOrdersQuery): Page<Order> {
    // 1. Parent must exist. 404, not empty Page.
    //    Returning [] for an unknown parent hides the mistake — a caller
    //    would show "no orders" instead of "restaurant does not exist".
    if (!this.restaurants[restaurantId]) {
      throw new NotFoundException(
        `restaurant with id "${restaurantId}" does not exist`,
      );
    }

    const restaurantOrders = this.orders.filter(
      (o) => o.restaurantId === restaurantId,
    );
    const filtered = this.applyFilters(restaurantOrders, query);
    const sorted = this.applySort(filtered, query.sort);
    return this.paginate(sorted, query.limit, query.offset);
  }

  // ===================================================================
  // SINGLE-RESOURCE ENDPOINTS
  // ===================================================================

  findOne(id: string): Order {
    const order = this.orders.find((o) => o.id === id);
    if (!order) {
      throw new NotFoundException(`order "${id}" does not exist`);
    }
    return order;
  }

  updateStatus(id: string, dto: UpdateStatusDto): Order {
    const order = this.findOne(id); // 404 first
    const allowed = ALLOWED_TRANSITIONS[order.status];
    if (!allowed.includes(dto.status)) {
      const allowedText = allowed.length
        ? allowed.join(', ')
        : 'none — this is a terminal state';
      throw new ConflictException(
        `cannot transition from ${order.status} to ${dto.status}. Allowed: ${allowedText}`,
      );
    }
    order.status = dto.status;
    return order;
  }

  remove(id: string): void {
    const index = this.orders.findIndex((o) => o.id === id);
    if (index === -1) {
      throw new NotFoundException(`order "${id}" does not exist`);
    }
    this.orders.splice(index, 1);
    // 204 is enforced at the controller with @HttpCode — returning nothing
    // here gives the controller nothing to serialize.
  }

  // ===================================================================
  // CREATE (unchanged apart from the new `area` field)
  // ===================================================================

  create(dto: CreateOrderDto, forceError?: string): Order {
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
    // Implicit in the in-memory model; explicit FK check in a real DB.

    // ---- 4. WORK ----
    if (forceError === 'type') {
      (null as unknown as { boom: () => void }).boom();
    }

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

    // Server computes every money field. Client-sent totals are ignored.
    const tipSantim = dto.tipSantim ?? 0;
    const totalSantim = subtotalSantim + tipSantim;

    const order: Order = {
      id: `o-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      restaurantId: dto.restaurantId,
      customerPhone: dto.customerPhone,
      area: dto.area ?? 'Unspecified',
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

  // ===================================================================
  // PRIVATE HELPERS
  // ===================================================================

  private applyFilters(orders: Order[], query: FindOrdersQuery): Order[] {
    let result = orders;
    if (query.status) {
      result = result.filter((o) => o.status === query.status);
    }
    if (query.area) {
      result = result.filter((o) => o.area === query.area);
    }
    return result;
  }

  private applyAreaFilter(orders: Order[], area?: string): Order[] {
    if (!area) return orders;
    return orders.filter((o) => o.area === area);
  }

  private applySort(
    orders: Order[],
    sort: 'createdAt' | 'totalSantim',
  ): Order[] {
    const copy = [...orders];
    if (sort === 'totalSantim') {
      copy.sort((a, b) => b.totalSantim - a.totalSantim);
    } else {
      copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return copy;
  }

  private paginate(
    orders: Order[],
    limit: number,
    offset: number,
  ): Page<Order> {
    const total = orders.length;
    const data = orders.slice(offset, offset + limit);
    return { data, total, limit, offset };
  }
}
