import { Injectable } from '@nestjs/common';

@Injectable()
export class SlowService {
  async wait(ms: number): Promise<{ waitedMs: number }> {
    await new Promise<void>((resolve) => setTimeout(resolve, ms));
    return { waitedMs: ms };
  }
}
