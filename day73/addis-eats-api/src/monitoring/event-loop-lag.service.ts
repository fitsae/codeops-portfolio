import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { monitorEventLoopDelay, type Histogram } from 'node:perf_hooks';

@Injectable()
export class EventLoopLagService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('EventLoopLag');
  // The histogram records from the moment it is created.
  private readonly histogram: Histogram = monitorEventLoopDelay({
    resolution: 20,
  });
  private timer?: NodeJS.Timeout;

  onModuleInit(): void {
    this.timer = setInterval(() => {
      const p99 = this.histogram.percentile(99) / 1e6; // values are nanoseconds
      const max = this.histogram.max / 1e6;
      this.logger.log(
        `event-loop lag p99=${p99.toFixed(1)}ms max=${max.toFixed(1)}ms`,
      );
      this.histogram.reset();
    }, 10_000);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
  }
}
