export const NOTIFICATIONS_QUEUE = 'notifications';
export const TRIAGE_QUEUE = 'triage';
export const MAINTENANCE_QUEUE = 'maintenance';

export const JOB_ORDER_PLACED = 'order-placed';
export const JOB_CLASSIFY = 'classify';
export const JOB_SWEEP = 'sweep-orphans';

// Five attempts, waiting 1s, 2s, 4s and 8s between them.
export const RETRY_OPTIONS = {
  attempts: 5,
  backoff: { type: 'exponential' as const, delay: 1000 },
  removeOnComplete: 500,
  removeOnFail: 1000,
};
