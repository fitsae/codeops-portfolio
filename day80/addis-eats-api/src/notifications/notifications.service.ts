import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import { currentReqId } from '../common/request-context';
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
  reqId?: string;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectQueue(NOTIFICATIONS_QUEUE) private readonly queue: Queue,
  ) {}

  orderPlaced(order: Order, lines: OrderLine[]): void {
    const reqId = currentReqId();
    const payload: OrderPlacedPayload = {
      orderId: order.id,
      customerId: order.customerId,
      restaurantId: order.restaurantId,
      totalSantim: order.totalSantim,
      lines,
      reqId,
    };

    this.queue
      .add(JOB_ORDER_PLACED, payload, {
        jobId: `order-placed-${order.id}`,
        removeOnComplete: true,
        removeOnFail: true,
      })
      .then((job) => {
        this.logger.log({
          reqId,
          msg: 'job queued',
          job: 'order-placed',
          jobId: job.id,
          orderId: order.id,
        });
      })
      .catch((err) =>
        this.logger.error({
          reqId,
          msg: 'could not enqueue order-placed',
          orderId: order.id,
          err: String(err),
        }),
      );
  }
}
