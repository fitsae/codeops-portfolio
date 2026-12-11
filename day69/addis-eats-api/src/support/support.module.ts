import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TriageModule } from '../triage/triage.module';
import { RETRY_OPTIONS, TRIAGE_QUEUE } from '../queue/queue.names';
import { SupportController } from './support.controller';
import { SupportService } from './support.service';
import { TriageProcessor } from './triage.processor';

@Module({
  imports: [
    TriageModule,
    BullModule.registerQueue({
      name: TRIAGE_QUEUE,
      defaultJobOptions: RETRY_OPTIONS,
    }),
  ],
  controllers: [SupportController],
  providers: [SupportService, TriageProcessor],
  exports: [SupportService],
})
export class SupportModule {}
