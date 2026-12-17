import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Cron } from '@nestjs/schedule';
import type { Queue } from 'bullmq';
import { JOB_SWEEP, MAINTENANCE_QUEUE } from '../queue/queue.names';

@Injectable()
export class MaintenanceScheduler {
  private readonly logger = new Logger(MaintenanceScheduler.name);

  constructor(@InjectQueue(MAINTENANCE_QUEUE) private readonly queue: Queue) {}

  // Monday 03:00, Addis Ababa time. It only enqueues. The maintenance worker does the work.
  @Cron('0 3 * * 1', { name: 'weekly-sweep', timeZone: 'Africa/Addis_Ababa' })
  async enqueueWeeklySweep(): Promise<void> {
    // en-CA formats the date as YYYY-MM-DD. The date in the jobId stops a second enqueue on the same day.
    const day = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Addis_Ababa',
    }).format(new Date());
    const jobId = `sweep-orphans:${day}`;
    await this.queue.add(JOB_SWEEP, { olderThanMs: 5 * 60 * 1000 }, { jobId });
    this.logger.log(`enqueued ${JOB_SWEEP} jobId=${jobId}`);
  }
}
