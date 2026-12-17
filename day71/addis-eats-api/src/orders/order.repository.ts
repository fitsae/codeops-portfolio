import { Injectable } from '@nestjs/common';
import { Order } from './order';
import { ORDER_SEED } from './orders.seed';

export const ORDER_REPOSITORY = 'ORDER_REPOSITORY';

export interface OrderRepository {
  findAll(): Promise<Order[]>;
  findById(id: number): Promise<Order | undefined>;
  create(input: Omit<Order, 'id'>): Promise<Order>;
  save(order: Order): Promise<Order>;
}

@Injectable()
export class InMemoryOrderRepository implements OrderRepository {
  private readonly orders = new Map<number, Order>(
    ORDER_SEED.map((o) => [o.id, { ...o }]),
  );
  private nextId = ORDER_SEED.length + 1;

  async findAll(): Promise<Order[]> {
    return Array.from(this.orders.values());
  }

  async findById(id: number): Promise<Order | undefined> {
    return this.orders.get(id);
  }

  async create(input: Omit<Order, 'id'>): Promise<Order> {
    const order: Order = { id: this.nextId++, ...input };
    this.orders.set(order.id, order);
    return order;
  }

  async save(order: Order): Promise<Order> {
    this.orders.set(order.id, order);
    return order;
  }
}
