import { Module } from '@nestjs/common';
import { EventLoopLagService } from './event-loop-lag.service';

@Module({ providers: [EventLoopLagService] })
export class MonitoringModule {}
