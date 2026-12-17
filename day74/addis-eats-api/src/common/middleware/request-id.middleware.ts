import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { runWithRequestContext } from '../request-context';

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(
    req: Request & { requestId?: string },
    res: Response,
    next: NextFunction,
  ): void {
    const header = req.headers['x-request-id'];
    const candidate = Array.isArray(header) ? header[0] : header;
    const reqId =
      typeof candidate === 'string' &&
      candidate.trim().length > 0 &&
      candidate.length <= 128
        ? candidate.trim()
        : randomUUID();

    req.requestId = reqId;
    (req as unknown as { id: string }).id = reqId;
    res.setHeader('x-request-id', reqId);
    runWithRequestContext({ reqId }, () => next());
  }
}
