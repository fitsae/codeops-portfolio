import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { MAINTENANCE_QUEUE, RETRY_OPTIONS } from '../queue/queue.names';
import { SupportModule } from '../support/support.module';
import { MaintenanceController } from './maintenance.controller';
import { MaintenanceProcessor } from './maintenance.processor';
import { MaintenanceScheduler } from './maintenance.scheduler';

@Module({
  imports: [
    SupportModule,
    BullModule.registerQueue({
      name: MAINTENANCE_QUEUE,
      defaultJobOptions: RETRY_OPTIONS,
    }),
  ],
  controllers: [MaintenanceController],
  providers: [MaintenanceScheduler, MaintenanceProcessor],
})
export class MaintenanceModule {}
