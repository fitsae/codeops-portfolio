import { Module } from '@nestjs/common';
import { BlockController } from './block.controller';
import { ProbeController } from './probe.controller';
import { SlowService } from './slow.service';

@Module({
  controllers: [ProbeController, BlockController],
  providers: [SlowService],
})
export class ProbeModule {}
