import { Module } from '@nestjs/common';
import { ProbeController } from './probe.controller';
import { SlowService } from './slow.service';

@Module({
  controllers: [ProbeController],
  providers: [SlowService],
})
export class ProbeModule {}
