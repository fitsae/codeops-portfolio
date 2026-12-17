import { InMemoryUserRepository } from '../auth/user.repository';
import { CatalogRepository } from '../catalog/catalog.repository';
import type { MailMessage, MailerService } from '../mail/mailer.interface';
import type { Order } from '../orders/order';
import { NotificationsService } from './notifications.service';

class RecordingMailer implements MailerService {
  readonly sent: MailMessage[] = [];
  async send(message: MailMessage): Promise<void> {
    this.sent.push(message);
  }
}

class FailingMailer implements MailerService {
  async send(): Promise<void> {
    throw new Error('smtp down');
  }
}

const order: Order = {
  id: 7,
  customerId: 'u-1',
  restaurantId: 2,
  status: 'PENDING',
  totalSantim: 87000,
};
const lines = [
  { name: 'Tibs', priceSantim: 42000 },
  { name: 'Kitfo', priceSantim: 45000 },
];

async function build(mailer: MailerService): Promise<NotificationsService> {
  const users = new InMemoryUserRepository();
  await users.create({
    id: 'u-1',
    email: 'abebe@addiseats.test',
    passwordHash: 'unused-in-this-test',
    roles: ['customer'],
    refreshHash: null,
  });
  return new NotificationsService(
    mailer,
    users,
    new CatalogRepository(),
    'http://localhost:5500',
  );
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

describe('NotificationsService.orderPlaced', () => {
  it('sends once when orderPlaced is called twice', async () => {
    const mailer = new RecordingMailer();
    const service = await build(mailer);

    service.orderPlaced(order, lines);
    service.orderPlaced(order, lines);
    await flush();

    expect(mailer.sent).toHaveLength(1);
  });

  it('does not throw when the mailer fails', async () => {
    const service = await build(new FailingMailer());

    expect(() => service.orderPlaced(order, lines)).not.toThrow();
    await flush();
  });
});
