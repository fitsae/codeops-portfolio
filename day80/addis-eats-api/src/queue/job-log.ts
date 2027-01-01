import type { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';

export function logJobOutcome(
  logger: Logger,
  queue: string,
  outcome: 'completed' | 'failed',
  job?: Job,
  err?: Error,
): void {
  const data = (job?.data ?? {}) as { reqId?: string };
  const fields = {
    reqId: data.reqId,
    queue,
    job: job?.name,
    jobId: job?.id,
    outcome,
    attempts: job?.attemptsMade,
  };
  if (outcome === 'failed') {
    logger.warn({ ...fields, err: err?.message });
  } else {
    logger.log({ ...fields, msg: `job ${outcome}` });
  }
}
