import type { Job } from 'bullmq';
import type { UserRepository } from '../auth/user.repository';
import { CatalogRepository } from '../catalog/catalog.repository';
import type { MailMessage, MailerService } from '../mail/mailer.interface';
import { NotificationsProcessor } from './notifications.processor';
import type { OrderPlacedPayload } from './notifications.service';
import type { SendMarkStore } from './send-mark.store';

class MemoryMarks implements SendMarkStore {
  private readonly keys = new Set<string>();
  async claim(key: string): Promise<boolean> {
    if (this.keys.has(key)) return false;
    this.keys.add(key);
    return true;
  }
  async release(key: string): Promise<void> {
    this.keys.delete(key);
  }
}

class RecordingMailer implements MailerService {
  readonly sent: MailMessage[] = [];
  async send(message: MailMessage): Promise<void> {
    this.sent.push(message);
  }
}

// Fails on the first call, then works.
class FlakyMailer implements MailerService {
  readonly sent: MailMessage[] = [];
  private failuresLeft = 1;
  async send(message: MailMessage): Promise<void> {
    if (this.failuresLeft-- > 0) throw new Error('SMTP connection refused');
    this.sent.push(message);
  }
}

const users: UserRepository = {
  findByEmail: async () => undefined,
  findById: async (id) =>
    id === 'u-1'
      ? {
          id: 'u-1',
          email: 'abebe@addiseats.test',
          passwordHash: 'x',
          roles: ['customer'],
          refreshHash: null,
        }
      : undefined,
  create: async (u) => u,
  setRefreshHash: async () => undefined,
};

const payload: OrderPlacedPayload = {
  orderId: 7,
  customerId: 'u-1',
  restaurantId: 2,
  totalSantim: 97000,
  lines: [
    { name: 'Tibs', priceSantim: 42000 },
    { name: 'Kitfo', priceSantim: 55000 },
  ],
};

function job(data: OrderPlacedPayload, id: string): Job<OrderPlacedPayload> {
  return {
    id,
    name: 'order-placed',
    data,
    attemptsMade: 0,
  } as unknown as Job<OrderPlacedPayload>;
}

function build(
  mailer: MailerService,
  marks = new MemoryMarks(),
): NotificationsProcessor {
  return new NotificationsProcessor(
    mailer,
    users,
    new CatalogRepository(),
    'http://localhost:5500',
    marks,
  );
}

describe('NotificationsProcessor: idempotency (criterion 4)', () => {
  it('the same job twice sends one email', async () => {
    const mailer = new RecordingMailer();
    const p = build(mailer);
    await p.process(job(payload, 'order-placed:7'));
    await p.process(job(payload, 'order-placed:7'));
    expect(mailer.sent).toHaveLength(1);
  });

  it('two different jobs for the same order still send one email', async () => {
    const mailer = new RecordingMailer();
    const p = build(mailer);
    await p.process(job(payload, 'order-placed:7'));
    await p.process(job(payload, 'order-placed:7-retry'));
    expect(mailer.sent).toHaveLength(1);
  });

  it('a different order sends its own email', async () => {
    const mailer = new RecordingMailer();
    const p = build(mailer);
    await p.process(job(payload, 'order-placed:7'));
    await p.process(job({ ...payload, orderId: 8 }, 'order-placed:8'));
    expect(mailer.sent).toHaveLength(2);
  });
});

describe('NotificationsProcessor: retry (criterion 2 and 3)', () => {
  it('a failed send rethrows, so BullMQ schedules a retry', async () => {
    const p = build(new FlakyMailer());
    await expect(p.process(job(payload, 'order-placed:7'))).rejects.toThrow(
      'SMTP connection refused',
    );
  });

  it('the retry sends, because the failed attempt released the mark', async () => {
    const mailer = new FlakyMailer();
    const p = build(mailer);
    await expect(p.process(job(payload, 'order-placed:7'))).rejects.toThrow();
    await p.process(job(payload, 'order-placed:7'));
    expect(mailer.sent).toHaveLength(1);
  });

  it('the message keeps the order number, restaurant, total and link', async () => {
    const mailer = new RecordingMailer();
    await build(mailer).process(job(payload, 'order-placed:7'));
    const [m] = mailer.sent;
    expect(m.subject).toContain('#7');
    expect(m.subject).toContain('Bole Grill');
    expect(m.subject).toContain('970.00 ETB');
    expect(m.html).toContain('http://localhost:5500/orders/7');
    expect(m.text).toContain('Tibs');
  });
});
