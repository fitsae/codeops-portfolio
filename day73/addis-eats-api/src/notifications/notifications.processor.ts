import { Inject, Logger } from '@nestjs/common';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { USER_REPOSITORY, type UserRepository } from '../auth/user.repository';
import { CatalogRepository } from '../catalog/catalog.repository';
import { maskEmail } from '../mail/format';
import { MAILER, type MailerService } from '../mail/mailer.interface';
import { NOTIFICATIONS_QUEUE } from '../queue/queue.names';
import { logJobOutcome } from '../queue/job-log';
import { APP_URL } from './notification.tokens';
import {
  confirmationHtml,
  confirmationSubject,
  confirmationText,
  type ConfirmationView,
} from './order-confirmed.template';
import { MARK_STORE, type SendMarkStore } from './send-mark.store';
import type { OrderPlacedPayload } from './notifications.service';

@Processor(NOTIFICATIONS_QUEUE)
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(
    @Inject(MAILER) private readonly mailer: MailerService,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    private readonly catalog: CatalogRepository,
    @Inject(APP_URL) private readonly appUrl: string,
    @Inject(MARK_STORE) private readonly marks: SendMarkStore,
  ) {
    super();
  }

  async process(job: Job<OrderPlacedPayload>): Promise<void> {
    this.logger.log(`order-placed job started order=${job.data.orderId}`);
    const key = `order-placed:${job.data.orderId}`;

    // The mark is written by the worker before sending. A duplicate job finds it and sends nothing.
    if (!(await this.marks.claim(key))) {
      this.logger.log(`skip duplicate job=${job.id} key=${key} (already sent)`);
      return;
    }

    try {
      await this.send(job.data);
    } catch (err) {
      // Release the mark so the next attempt can send. Rethrow so BullMQ schedules the retry.
      await this.marks.release(key);
      throw err;
    }
  }

  private async send(p: OrderPlacedPayload): Promise<void> {
    const owner = await this.users.findById(p.customerId);
    if (!owner) {
      throw new Error(`owner ${p.customerId} not found`);
    }
    const view: ConfirmationView = {
      orderId: p.orderId,
      restaurantName:
        this.catalog.restaurant(p.restaurantId)?.name ?? 'your restaurant',
      lines: p.lines,
      totalSantim: p.totalSantim,
      link: `${this.appUrl}/orders/${p.orderId}`,
    };
    await this.mailer.send({
      to: owner.email,
      subject: confirmationSubject(view),
      html: confirmationHtml(view),
      text: confirmationText(view),
      idempotencyKey: `order-placed:${p.orderId}`,
    });
    this.logger.log(
      `order-placed sent order=${p.orderId} to=${maskEmail(owner.email)}`,
    );
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job): void {
    logJobOutcome(this.logger, NOTIFICATIONS_QUEUE, 'completed', job);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job | undefined, err: Error): void {
    logJobOutcome(this.logger, NOTIFICATIONS_QUEUE, 'failed', job, err);
  }
}
