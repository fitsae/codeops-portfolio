import { Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/jwt.strategy';
import { Order, OrderStatus } from './order';
import { OrderPolicy } from './order.policy';
import { ORDER_REPOSITORY, type OrderRepository } from './order.repository';

@Injectable()
export class OrdersService {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly repo: OrderRepository,
    private readonly policy: OrderPolicy,
  ) {}

  findById(id: number): Promise<Order | undefined> {
    return this.repo.findById(id);
  }

  // The collection is filtered with the same policy as the member, so the two cannot disagree.
  async findVisibleTo(user: AuthUser): Promise<Order[]> {
    const all = await this.repo.findAll();
    return all.filter((order) => this.policy.can(user, order, 'read'));
  }

  setStatus(order: Order, status: OrderStatus): Promise<Order> {
    return this.repo.save({ ...order, status });
  }
}
