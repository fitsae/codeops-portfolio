import { Logger } from '@nestjs/common';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { logJobOutcome } from '../queue/job-log';
import { MAINTENANCE_QUEUE } from '../queue/queue.names';
import { SupportService } from '../support/support.service';

@Processor(MAINTENANCE_QUEUE)
export class MaintenanceProcessor extends WorkerHost {
  private readonly logger = new Logger(MaintenanceProcessor.name);

  constructor(private readonly support: SupportService) {
    super();
  }

  async process(
    job: Job<{ olderThanMs: number }>,
  ): Promise<{ requeued: number }> {
    const requeued = await this.support.requeueOrphans(job.data.olderThanMs);
    this.logger.log(
      `sweep requeued=${requeued} olderThanMs=${job.data.olderThanMs}`,
    );
    return { requeued };
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job): void {
    logJobOutcome(this.logger, MAINTENANCE_QUEUE, 'completed', job);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job | undefined, err: Error): void {
    logJobOutcome(this.logger, MAINTENANCE_QUEUE, 'failed', job, err);
  }
}
