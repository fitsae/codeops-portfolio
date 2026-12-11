import { Global, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { config } from '../config/config';
import { redisProvider, REDIS } from './redis.provider';

@Global()
@Module({
  imports: [
    BullModule.forRoot({
      connection: { host: config.REDIS_HOST, port: config.REDIS_PORT },
    }),
  ],
  providers: [redisProvider],
  exports: [REDIS],
})
export class QueueModule {}
