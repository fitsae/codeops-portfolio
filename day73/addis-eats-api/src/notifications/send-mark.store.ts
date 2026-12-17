import { Inject, Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS } from '../queue/redis.provider';

export const MARK_STORE = 'MARK_STORE';

export interface SendMarkStore {
  // true if this caller is the first to claim the key
  claim(key: string): Promise<boolean>;
  release(key: string): Promise<void>;
}

@Injectable()
export class RedisSendMarkStore implements SendMarkStore {
  // The Redis import above is a value import, not `import type`, so the decorator metadata compiles.
  constructor(@Inject(REDIS) private readonly redis: Redis) {}

  async claim(key: string): Promise<boolean> {
    // SET ... NX: only the first caller gets 'OK'. The mark expires after 30 days.
    const result = await this.redis.set(
      `mark:${key}`,
      '1',
      'EX',
      2592000,
      'NX',
    );
    return result === 'OK';
  }

  async release(key: string): Promise<void> {
    await this.redis.del(`mark:${key}`);
  }
}
