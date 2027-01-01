import type { Queue } from 'bullmq';
import { NotificationsService } from './notifications.service';
import type { Order } from '../orders/order';

const order: Order = {
  id: 7,
  customerId: 'u-1',
  restaurantId: 2,
  status: 'PENDING',
  totalSantim: 97000,
};
const lines = [
  { name: 'Tibs', priceSantim: 42000 },
  { name: 'Kitfo', priceSantim: 55000 },
];

// A queue double that records every job added to it.
function recordingQueue(): {
  queue: Queue;
  added: Array<{ name: string; opts: unknown }>;
} {
  const added: Array<{ name: string; opts: unknown }> = [];
  const queue = {
    add: async (name: string, _data: unknown, opts: unknown) => {
      added.push({ name, opts });
      return {} as never;
    },
  } as unknown as Queue;
  return { queue, added };
}

describe('NotificationsService.orderPlaced (producer)', () => {
  it('enqueues one order-placed job per order', async () => {
    const { queue, added } = recordingQueue();
    new NotificationsService(queue).orderPlaced(order, lines);
    await new Promise((r) => setImmediate(r));
    expect(added).toHaveLength(1);
    expect(added[0].name).toBe('order-placed');
  });

  it('uses the order id as the job id, so a repeat adds no second job', async () => {
    const { queue, added } = recordingQueue();
    const service = new NotificationsService(queue);
    service.orderPlaced(order, lines);
    service.orderPlaced(order, lines);
    await new Promise((r) => setImmediate(r));
    expect(
      added.every(
        (a) => (a.opts as { jobId: string }).jobId === 'order-placed:7',
      ),
    ).toBe(true);
  });

  it('does not throw when the queue rejects the add', async () => {
    const queue = {
      add: async () => {
        throw new Error('redis down');
      },
    } as unknown as Queue;
    expect(() =>
      new NotificationsService(queue).orderPlaced(order, lines),
    ).not.toThrow();
    await new Promise((r) => setImmediate(r));
  });
});
