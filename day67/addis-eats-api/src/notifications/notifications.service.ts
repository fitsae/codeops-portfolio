import { Inject, Injectable, Logger } from '@nestjs/common';
import { USER_REPOSITORY, type UserRepository } from '../auth/user.repository';
import { CatalogRepository } from '../catalog/catalog.repository';
import { maskEmail } from '../mail/format';
import { MAILER, type MailerService } from '../mail/mailer.interface';
import type { Order } from '../orders/order';
import {
  confirmationHtml,
  confirmationSubject,
  confirmationText,
  type ConfirmationView,
  type OrderLine,
} from './order-confirmed.template';

export const APP_URL = 'APP_URL';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly sentKeys = new Set<string>();

  constructor(
    @Inject(MAILER) private readonly mailer: MailerService,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    private readonly catalog: CatalogRepository,
    @Inject(APP_URL) private readonly appUrl: string,
  ) {}

  // Synchronous and fire-and-forget: the order request never waits for mail.
  orderPlaced(order: Order, lines: OrderLine[]): void {
    const key = `order-placed:${order.id}`;
    if (this.sentKeys.has(key)) {
      return; // already sent or in flight for this order
    }
    this.sentKeys.add(key);
    void this.deliver(key, order, lines);
  }

  private async deliver(
    key: string,
    order: Order,
    lines: OrderLine[],
  ): Promise<void> {
    try {
      const owner = await this.users.findById(order.customerId);
      if (!owner) {
        throw new Error(`owner ${order.customerId} not found`);
      }
      const view: ConfirmationView = {
        orderId: order.id,
        restaurantName:
          this.catalog.restaurant(order.restaurantId)?.name ??
          'your restaurant',
        lines,
        totalSantim: order.totalSantim,
        link: `${this.appUrl}/orders/${order.id}`,
      };
      await this.mailer.send({
        to: owner.email,
        subject: confirmationSubject(view),
        html: confirmationHtml(view),
        text: confirmationText(view),
        idempotencyKey: key,
      });
      this.logger.log(
        `order-placed notification sent order=${order.id} to=${maskEmail(owner.email)}`,
      );
    } catch (err) {
      // Removing the key lets a manual retry send again. Nothing retries automatically.
      this.sentKeys.delete(key);
      this.logger.error(
        `order-placed notification failed order=${order.id}: ${String(err)}`,
      );
    }
  }
}
