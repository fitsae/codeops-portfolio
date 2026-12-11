import type { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';

// One line per completed or failed job, with the attempt number and whether BullMQ will retry.
export function logJobOutcome(
  logger: Logger,
  queue: string,
  outcome: 'completed' | 'failed',
  job: Job | undefined,
  err?: Error,
): void {
  if (!job) {
    logger.error(
      `job ${outcome} queue=${queue} (no job data) error=${err?.message ?? 'unknown'}`,
    );
    return;
  }
  const max = job.opts.attempts ?? 1;
  if (outcome === 'completed') {
    logger.log(
      `job completed queue=${queue} name=${job.name} id=${job.id} attempt=${job.attemptsMade}/${max}`,
    );
  } else {
    const willRetry = job.attemptsMade < max;
    logger.error(
      `job failed queue=${queue} name=${job.name} id=${job.id} attempt=${job.attemptsMade}/${max} ` +
        `willRetry=${willRetry} error=${err?.message ?? 'unknown'}`,
    );
  }
}
