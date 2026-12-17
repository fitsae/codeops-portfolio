import {
  Controller,
  HttpCode,
  Post,
  Query,
  ParseIntPipe,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import {
  ApiAcceptedResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Queue } from 'bullmq';
import { Roles } from '../common/decorators/roles.decorator';
import {
  ErrorResponseDto,
  MaintenanceSweepDto,
} from '../common/dto/api-models.dto';
import { JOB_SWEEP, MAINTENANCE_QUEUE } from '../queue/queue.names';

@ApiTags('maintenance')
@ApiBearerAuth('bearer')
@Controller('maintenance')
export class MaintenanceController {
  constructor(@InjectQueue(MAINTENANCE_QUEUE) private readonly queue: Queue) {}

  @Roles('staff')
  @HttpCode(202)
  @ApiOperation({ summary: 'Queue an orphan sweep now (staff)' })
  @ApiQuery({
    name: 'olderThanMs',
    required: false,
    type: Number,
    example: 300000,
    description:
      'Only consider items older than this many milliseconds. Default 5 minutes.',
  })
  @ApiAcceptedResponse({
    type: MaintenanceSweepDto,
    description: 'Sweep queued; the worker does the work.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Missing, expired or tampered access token.',
  })
  @ApiForbiddenResponse({ type: ErrorResponseDto, description: 'Not staff.' })
  @Post('sweep')
  async enqueueSweep(
    @Query('olderThanMs', new ParseIntPipe({ optional: true }))
    olderThanMs?: number,
  ): Promise<{ queued: true; jobId: string }> {
    const jobId = `sweep-orphans-manual-${Date.now()}`;
    await this.queue.add(
      JOB_SWEEP,
      { olderThanMs: olderThanMs ?? 5 * 60 * 1000 },
      { jobId },
    );
    return { queued: true, jobId };
  }
}
