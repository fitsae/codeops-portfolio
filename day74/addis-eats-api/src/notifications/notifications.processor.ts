import { Inject, Logger } from '@nestjs/common';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { USER_REPOSITORY, type UserRepository } from '../auth/user.repository';
import { CatalogRepository } from '../catalog/catalog.repository';
import { runWithRequestContext } from '../common/request-context';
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
    const reqId = job.data.reqId;
    return runWithRequestContext(reqId ? { reqId } : undefined, async () => {
      const started = Date.now();
      this.logger.log({
        reqId,
        msg: 'job started',
        job: 'order-placed',
        jobId: job.id,
        orderId: job.data.orderId,
      });

      const key = `order-placed:${job.data.orderId}`;
      if (!(await this.marks.claim(key))) {
        this.logger.log({
          reqId,
          msg: 'skip duplicate job',
          job: 'order-placed',
          jobId: job.id,
          orderId: job.data.orderId,
        });
        return;
      }

      try {
        await this.send(job.data);
        this.logger.log({
          reqId,
          msg: 'job completed',
          job: 'order-placed',
          jobId: job.id,
          orderId: job.data.orderId,
          ms: Date.now() - started,
          attempts: (job.attemptsMade ?? 0) + 1,
        });
      } catch (err) {
        await this.marks.release(key);
        throw err;
      }
    });
  }

  private async send(p: OrderPlacedPayload): Promise<void> {
    const owner = await this.users.findById(p.customerId);
    if (!owner) throw new Error(`owner ${p.customerId} not found`);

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

    this.logger.log({
      reqId: p.reqId,
      msg: 'order-placed sent',
      orderId: p.orderId,
      customerId: p.customerId,
    });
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
