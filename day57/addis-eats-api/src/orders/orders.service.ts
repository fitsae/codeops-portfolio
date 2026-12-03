import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Page } from '../common/pagination/page';
import { RESTAURANTS } from '../restaurants/restaurants.data';
import { CreateOrderDto } from './dto/create-order.dto';
import { FindOrdersQuery } from './dto/find-orders-query.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { ALLOWED_TRANSITIONS, OrderStatus } from './order-status.enum';
import { Order, OrderLine, Restaurant } from './order.types';
import { SEED_ORDERS } from './orders.seed';

const SORTABLE_FIELDS = [
  'createdAt',
  'totalSantim',
  'subtotalSantim',
  'id',
] as const;
type SortableField = (typeof SORTABLE_FIELDS)[number];

@Injectable()
export class OrdersService {
  private readonly restaurants: Record<string, Restaurant> = RESTAURANTS;
  private readonly orders: Order[] = [...SEED_ORDERS];

  // ===================================================================
  // COLLECTION — every one returns Page<T>
  // ===================================================================

  findAll(query: FindOrdersQuery): Page<Record<string, unknown>> {
    const filtered = this.applyFilters(this.orders, query);
    const sorted = this.applySort(filtered, query.sort);
    const paged = this.paginate(sorted, query.limit, query.offset);
    return this.projectFields(paged, query.fields);
  }

  findPending(query: FindOrdersQuery): Page<Record<string, unknown>> {
    const pending = this.orders.filter((o) => o.status === OrderStatus.PENDING);
    const filtered = this.applyFilters(pending, query);
    const sorted = this.applySort(filtered, query.sort);
    const paged = this.paginate(sorted, query.limit, query.offset);
    return this.projectFields(paged, query.fields);
  }

  findByRestaurant(
    restaurantId: string,
    query: FindOrdersQuery,
  ): Page<Record<string, unknown>> {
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
    const paged = this.paginate(sorted, query.limit, query.offset);
    return this.projectFields(paged, query.fields);
  }

  // ===================================================================
  // SINGLE RESOURCE
  // ===================================================================

  findOne(id: string): Order {
    const order = this.orders.find((o) => o.id === id);
    if (!order) {
      throw new NotFoundException(`order "${id}" does not exist`);
    }
    return order;
  }

  updateStatus(id: string, dto: UpdateStatusDto): Order {
    const order = this.findOne(id);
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

  /**
   * DELETE — idempotent.
   *
   * Calling twice returns 204 both times. The first call removes the
   * order; the second call finds nothing to remove and returns 204
   * anyway. This is the HTTP definition of idempotent: the client can
   * retry a failed request without worrying about double-deletion.
   *
   * Contrast with the Day 56 version, which threw 404 on the second
   * call. That was correct under a strict "the resource must exist"
   * reading, but retries then need special-casing at the client.
   */
  remove(id: string): void {
    const index = this.orders.findIndex((o) => o.id === id);
    if (index === -1) return; // already gone — success
    this.orders.splice(index, 1);
  }

  // ===================================================================
  // CREATE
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
  // PRIVATE HELPERS — filter, sort, paginate, project
  // ===================================================================

  private applyFilters(orders: Order[], query: FindOrdersQuery): Order[] {
    let result = orders;

    if (query.status) {
      const statuses = query.status
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const valid = Object.values(OrderStatus) as string[];
      for (const s of statuses) {
        if (!valid.includes(s)) {
          throw new BadRequestException(
            `invalid status "${s}". Allowed: ${valid.join(', ')}`,
          );
        }
      }
      result = result.filter((o) => statuses.includes(o.status));
    }

    if (query.area) {
      const areas = query.area
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      result = result.filter((o) => areas.includes(o.area));
    }

    return result;
  }

  private applySort(orders: Order[], sort?: string): Order[] {
    // Default: newest first
    const spec = sort || '-createdAt';
    const descending = spec.startsWith('-');
    const field = (descending ? spec.slice(1) : spec) as SortableField;

    if (!SORTABLE_FIELDS.includes(field)) {
      throw new BadRequestException(
        `invalid sort field "${field}". Allowed: ${SORTABLE_FIELDS.join(', ')} (prefix with - for descending)`,
      );
    }

    const copy = [...orders];
    copy.sort((a, b) => {
      const av = a[field];
      const bv = b[field];
      if (typeof av === 'string' && typeof bv === 'string') {
        return descending ? bv.localeCompare(av) : av.localeCompare(bv);
      }
      const an = av as number;
      const bn = bv as number;
      return descending ? bn - an : an - bn;
    });
    return copy;
  }

  private paginate(
    orders: Order[],
    limit: number,
    offset: number,
  ): Page<Order> {
    return {
      data: orders.slice(offset, offset + limit),
      total: orders.length,
      limit,
      offset,
    };
  }

  /**
   * ?fields= projection.
   * When fields is present, each record is reduced to only the named
   * keys. The envelope (data/total/limit/offset) stays identical so a
   * client that already parses Page<T> keeps working.
   */
  private projectFields(
    page: Page<Order>,
    fields?: string,
  ): Page<Record<string, unknown>> {
    if (!fields) {
      return page as unknown as Page<Record<string, unknown>>;
    }

    const fieldList = fields
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean);
    const data = page.data.map((order) => {
      const projected: Record<string, unknown> = {};
      for (const f of fieldList) {
        if (f in order) {
          projected[f] = (order as unknown as Record<string, unknown>)[f];
        }
      }
      return projected;
    });
    return { ...page, data };
  }
}
