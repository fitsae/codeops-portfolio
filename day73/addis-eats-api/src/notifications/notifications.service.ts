import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import type { Order } from '../orders/order';
import { JOB_ORDER_PLACED, NOTIFICATIONS_QUEUE } from '../queue/queue.names';

export interface OrderLine {
  name: string;
  priceSantim: number;
}

export interface OrderPlacedPayload {
  orderId: number;
  customerId: string;
  restaurantId: number;
  totalSantim: number;
  lines: OrderLine[];
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectQueue(NOTIFICATIONS_QUEUE) private readonly queue: Queue,
  ) {}

  // Returns at once. The jobId is the order, so adding the same order twice
  // while the first job is still queued creates one job. Finished jobs are
  // removed so a fresh order with the same id after a restart is not deduped.
  orderPlaced(order: Order, lines: OrderLine[]): void {
    const payload: OrderPlacedPayload = {
      orderId: order.id,
      customerId: order.customerId,
      restaurantId: order.restaurantId,
      totalSantim: order.totalSantim,
      lines,
    };
    this.queue
      .add(JOB_ORDER_PLACED, payload, {
        jobId: `order-placed-${order.id}`,
        removeOnComplete: true,
        removeOnFail: true,
      })
      .catch((err) =>
        this.logger.error(
          `could not enqueue order-placed order=${order.id}: ${String(err)}`,
        ),
      );
  }
}
