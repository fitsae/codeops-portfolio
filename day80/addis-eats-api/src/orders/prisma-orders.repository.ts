import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { Order, OrderLine, OrderStatus } from './order';
import type { OrderRepository } from './order.repository';

const WITH_ITEMS = { items: true } as const;

// Local shape of an order row with its lines. Prisma's types stop at this file.
interface OrderRow {
  id: number;
  customerId: string;
  restaurantId: number;
  courierId: string | null;
  status: string;
  totalSantim: number;
  items: Array<{ dishId: number; quantity: number; unitPriceSantim: number }>;
}

function toDomain(row: OrderRow): Order {
  return {
    id: row.id,
    customerId: row.customerId,
    restaurantId: row.restaurantId,
    courierId: row.courierId ?? undefined,
    status: row.status as OrderStatus,
    totalSantim: row.totalSantim,
    lines: row.items.map((i): OrderLine => ({
      dishId: i.dishId,
      quantity: i.quantity,
      unitPriceSantim: i.unitPriceSantim,
    })),
  };
}

@Injectable()
export class PrismaOrdersRepository implements OrderRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Order[]> {
    const rows = await this.prisma.order.findMany({ include: WITH_ITEMS, orderBy: { id: 'asc' } });
    return rows.map(toDomain);
  }

  async findById(id: number): Promise<Order | undefined> {
    const row = await this.prisma.order.findUnique({ where: { id }, include: WITH_ITEMS });
    return row ? toDomain(row) : undefined;
  }

  // The header and every line share one transaction. A failing line rolls the header back too.
  async create(input: Omit<Order, 'id'>): Promise<Order> {
    const row = await this.prisma.$transaction(async (tx) => {
      const header = await tx.order.create({
        data: {
          customerId: input.customerId,
          restaurantId: input.restaurantId,
          courierId: input.courierId ?? null,
          status: input.status,
          totalSantim: input.totalSantim,
        },
      });
      for (const line of input.lines) {
        await tx.orderItem.create({
          data: {
            orderId: header.id,
            dishId: line.dishId,
            quantity: line.quantity,
            unitPriceSantim: line.unitPriceSantim,
          },
        });
      }
      return tx.order.findUniqueOrThrow({ where: { id: header.id }, include: WITH_ITEMS });
    });
    return toDomain(row);
  }

  async save(order: Order): Promise<Order> {
    const row = await this.prisma.order.update({
      where: { id: order.id },
      data: { status: order.status, courierId: order.courierId ?? null },
      include: WITH_ITEMS,
    });
    return toDomain(row);
  }
}