import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/jwt.strategy';
import { CatalogRepository } from '../catalog/catalog.repository';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { Order, OrderStatus } from './order';
import { OrderPolicy } from './order.policy';
import { ORDER_REPOSITORY, type OrderRepository } from './order.repository';

@Injectable()
export class OrdersService {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly repo: OrderRepository,
    private readonly policy: OrderPolicy,
    private readonly catalog: CatalogRepository,
    private readonly notifications: NotificationsService,
  ) {}

  findById(id: number): Promise<Order | undefined> {
    return this.repo.findById(id);
  }

  async findVisibleTo(user: AuthUser): Promise<Order[]> {
    const all = await this.repo.findAll();
    return all.filter((order) => this.policy.can(user, order, 'read'));
  }

  setStatus(order: Order, status: OrderStatus): Promise<Order> {
    return this.repo.save({ ...order, status });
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
    });

    // Returns immediately. A mail failure never reaches this request.
    this.notifications.orderPlaced(
      order,
      dishes.map((d) => ({ name: d.name, priceSantim: d.priceSantim })),
    );
    return order;
  }
}
