import { Logger } from '@nestjs/common';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { logJobOutcome } from '../queue/job-log';
import { TRIAGE_QUEUE } from '../queue/queue.names';
import { SupportService } from './support.service';

@Processor(TRIAGE_QUEUE)
export class TriageProcessor extends WorkerHost {
  private readonly logger = new Logger(TriageProcessor.name);

  constructor(private readonly support: SupportService) {
    super();
  }

  async process(job: Job<{ id: number; message: string }>): Promise<void> {
    this.logger.log(`triage job started id=${job.data.id}`);
    await this.support.classifyNow(job.data.id, job.data.message);
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job): void {
    logJobOutcome(this.logger, TRIAGE_QUEUE, 'completed', job);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job | undefined, err: Error): void {
    logJobOutcome(this.logger, TRIAGE_QUEUE, 'failed', job, err);
  }
}
