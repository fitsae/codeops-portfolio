import {
  Controller,
  HttpCode,
  Post,
  Query,
  ParseIntPipe,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Queue } from 'bullmq';
import { Roles } from '../common/decorators/roles.decorator';
import { JOB_SWEEP, MAINTENANCE_QUEUE } from '../queue/queue.names';

@ApiTags('maintenance')
@ApiBearerAuth('bearer')
@Controller('maintenance')
export class MaintenanceController {
  constructor(@InjectQueue(MAINTENANCE_QUEUE) private readonly queue: Queue) {}

  @ApiOperation({ summary: 'Queue an orphan sweep now (staff)' })
  @ApiResponse({
    status: 202,
    description: 'Sweep queued; the worker does the work',
  })
  @ApiResponse({ status: 403, description: 'Not staff' })
  @Roles('staff')
  @HttpCode(202)
  @Post('sweep')
  async enqueueSweep(
    @Query('olderThanMs', new ParseIntPipe({ optional: true }))
    olderThanMs?: number,
  ): Promise<{ queued: true; jobId: string }> {
    const jobId = `sweep-orphans:manual:${Date.now()}`;
    await this.queue.add(
      JOB_SWEEP,
      { olderThanMs: olderThanMs ?? 5 * 60 * 1000 },
      { jobId },
    );
    return { queued: true, jobId };
  }
}
