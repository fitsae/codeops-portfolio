import Redis from 'ioredis';
import { config } from '../config/config';

export const REDIS = 'REDIS';

export const redisProvider = {
  provide: REDIS,
  useFactory: (): Redis =>
    new Redis({
      host: config.REDIS_HOST,
      port: config.REDIS_PORT,
      maxRetriesPerRequest: null, // keep retrying instead of failing jobs while Redis restarts
    }),
};