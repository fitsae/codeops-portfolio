import { Controller, Get, ParseIntPipe, Query } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { Worker } from 'node:worker_threads';
import * as path from 'node:path';
import { Public } from '../auth/public.decorator';
import {
  BlockResponseDto,
  OffloadResponseDto,
} from '../common/dto/api-models.dto';

@ApiTags('probe')
@Controller('probe')
export class BlockController {
  @Public()
  @ApiOperation({ summary: 'Block the event loop for ms (demo of lag)' })
  @ApiQuery({ name: 'ms', required: true, type: Number, example: 100 })
  @ApiOkResponse({
    type: BlockResponseDto,
    description: 'Returned after blocking.',
  })
  @Get('block')
  block(@Query('ms', ParseIntPipe) ms: number): { blockedMs: number } {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      // deliberately blocking
    }
    return { blockedMs: ms };
  }

  @Public()
  @ApiOperation({ summary: 'Same work on a worker thread (demo of lag fix)' })
  @ApiQuery({ name: 'ms', required: true, type: Number, example: 100 })
  @ApiOkResponse({
    type: OffloadResponseDto,
    description: 'Returned after the worker finishes.',
  })
  @Get('offload')
  offload(@Query('ms', ParseIntPipe) ms: number): Promise<{ spunMs: number }> {
    return new Promise((resolve, reject) => {
      // Needs the compiled spin.worker.js in dist. Run with npm run build, then start:prod.
      const worker = new Worker(path.join(__dirname, 'spin.worker.js'), {
        workerData: { ms },
      });
      worker.once('message', resolve);
      worker.once('error', reject);
    });
  }
}
