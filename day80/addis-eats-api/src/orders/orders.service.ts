import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import type { AuthUser } from '../auth/jwt.strategy';
import { EventEmitter2 } from 'eventemitter2';
import { currentReqId } from '../common/request-context';
import { CatalogRepository } from '../catalog/catalog.repository';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateOrderDto } from './dto/create-order.dto';
import type { Order, OrderStatus } from './order';
import {
  ORDER_EVENTS,
  type OrderPlaced,
  type OrderStatusChanged,
} from './order.events';
import { OrderPolicy } from './order.policy';
import { ORDER_REPOSITORY, type OrderRepository } from './order.repository';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @Inject(ORDER_REPOSITORY) private readonly repo: OrderRepository,
    private readonly policy: OrderPolicy,
    private readonly catalog: CatalogRepository,
    private readonly notifications: NotificationsService,
    private readonly events: EventEmitter2,
  ) {}

  findById(id: number): Promise<Order | undefined> {
    return this.repo.findById(id);
  }

  async findVisibleTo(user: AuthUser): Promise<Order[]> {
    const all = await this.repo.findAll();
    return all.filter((order) => this.policy.can(user, order, 'read'));
  }

  async setStatus(order: Order, status: OrderStatus): Promise<Order> {
    const previousStatus = order.status;
    const saved = await this.repo.save({ ...order, status });

    // Records a fact about what happened. Listeners react to it;
    // this service does not know who they are and never calls the gateway.
    const fact: OrderStatusChanged = {
      orderId: saved.id,
      customerId: saved.customerId,
      restaurantId: saved.restaurantId,
      courierId: saved.courierId,
      previousStatus,
      status: saved.status,
      changedAt: new Date().toISOString(),
    };
    this.logger.log({
      reqId: currentReqId(),
      msg: 'order status changed',
      orderId: saved.id,
      status: saved.status,
    });
    this.events.emit(ORDER_EVENTS.STATUS_CHANGED, fact);
    return saved;
  }

  async create(customerId: string, dto: CreateOrderDto): Promise<Order> {
    if (!this.catalog.restaurant(dto.restaurantId)) {
      throw new BadRequestException(
        `restaurant ${dto.restaurantId} does not exist`,
      );
    }

    // The server computes the total from the catalog. The client never sends a price.
    const dishes = dto.dishIds.map((id) => {
      const dish = this.catalog.dish(id);
      if (!dish || dish.restaurantId !== dto.restaurantId) {
        throw new BadRequestException(
          `dish ${id} is not on this restaurant's menu`,
        );
      }
      return dish;
    });
    const totalSantim = dishes.reduce((sum, d) => sum + d.priceSantim, 0);

    const order = await this.repo.create({
      customerId,
      restaurantId: dto.restaurantId,
      status: 'PENDING',
      totalSantim,
      lines: dishes.map((d) => ({
        dishId: d.id,
        quantity: 1,
        unitPriceSantim: d.priceSantim,
      })),
    });

    this.logger.log({
      reqId: currentReqId(),
      msg: 'order created',
      orderId: order.id,
      totalSantim: order.totalSantim,
      customerId: order.customerId,
      restaurantId: order.restaurantId,
    });

    const placed: OrderPlaced = {
      orderId: order.id,
      customerId: order.customerId,
      restaurantId: order.restaurantId,
      totalSantim: order.totalSantim,
      placedAt: new Date().toISOString(),
    };
    this.events.emit(ORDER_EVENTS.PLACED, placed);

    this.notifications.orderPlaced(
      order,
      dishes.map((d) => ({ name: d.name, priceSantim: d.priceSantim })),
    );
    return order;
  }
}
