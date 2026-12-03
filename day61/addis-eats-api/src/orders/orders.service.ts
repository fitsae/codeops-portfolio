import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { paginate, Paginated } from '../pages/page';
import { FindOrdersQuery } from './dto/find-orders.query';
import { UpdateStatusDto } from './dto/update-status.dto';

export type OrderStatus = 'PENDING' | 'PREPARING' | 'DELIVERED' | 'CANCELLED';

export interface Order {
  id: number;
  restaurantId: number;
  status: OrderStatus;
  totalEtb: number;
  createdAt: string;
}

const ORDERS: Order[] = [
  {
    id: 1,
    restaurantId: 1,
    status: 'DELIVERED',
    totalEtb: 650,
    createdAt: '2026-11-01T12:30:00Z',
  },
  {
    id: 2,
    restaurantId: 2,
    status: 'PREPARING',
    totalEtb: 430,
    createdAt: '2026-11-02T18:10:00Z',
  },
  {
    id: 3,
    restaurantId: 1,
    status: 'PENDING',
    totalEtb: 350,
    createdAt: '2026-11-03T09:45:00Z',
  },
];

@Injectable()
export class OrdersService {
  findAll(query: FindOrdersQuery): Paginated<Order> {
    const filtered = query.status
      ? ORDERS.filter((o) => o.status === query.status)
      : ORDERS;
    return paginate(filtered, query.page, query.limit);
  }

  findOne(id: number): Order {
    const order = ORDERS.find((o) => o.id === id);
    if (!order) {
      throw new NotFoundException(`Order with id ${id} not found`);
    }
    return order;
  }

  updateStatus(id: number, dto: UpdateStatusDto): Order {
    const order = this.findOne(id);
    if (order.status === 'DELIVERED' || order.status === 'CANCELLED') {
      throw new BadRequestException(`Order ${id} is already ${order.status}`);
    }
    order.status = dto.status as OrderStatus;
    return order;
  }
}
