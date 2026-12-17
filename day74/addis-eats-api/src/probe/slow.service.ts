import { Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class SlowService {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(SlowService.name);
  }

  async wait(ms: number): Promise<{ waitedMs: number }> {
    this.logger.info({ ms }, 'starting wait');
    await new Promise<void>((resolve) => setTimeout(resolve, ms));
    this.logger.info({ ms }, 'finished wait');
    return { waitedMs: ms };
  }
}
