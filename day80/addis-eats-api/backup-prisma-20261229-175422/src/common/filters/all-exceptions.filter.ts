import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { currentReqId } from '../request-context';

function extractStatus(exception: unknown): number {
  if (exception instanceof HttpException) {
    const s = exception.getStatus();
    if (s !== 500) return s;
    // Nest may wrap a body-parser error in a generic 500; dig into the cause.
    const cause = (exception as { cause?: unknown }).cause;
    const fromCause = extractStatus(cause);
    return fromCause !== HttpStatus.INTERNAL_SERVER_ERROR ? fromCause : s;
  }
  if (typeof exception === 'object' && exception !== null) {
    const e = exception as {
      status?: unknown;
      statusCode?: unknown;
      type?: unknown;
    };
    if (e.type === 'entity.too.large') return 413;
    if (typeof e.status === 'number' && e.status >= 400 && e.status < 600) {
      return e.status;
    }
    if (
      typeof e.statusCode === 'number' &&
      e.statusCode >= 400 &&
      e.statusCode < 600
    ) {
      return e.statusCode;
    }
  }
  return HttpStatus.INTERNAL_SERVER_ERROR;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request & { requestId?: string }>();
    const res = ctx.getResponse<Response>();
    const status = extractStatus(exception);

    const body =
      exception instanceof HttpException ? exception.getResponse() : undefined;
    let message: string | string[] = 'Internal server error';
    let error =
      status === 413
        ? 'Payload Too Large'
        : (HttpStatus[status] ?? 'Internal Server Error');

    if (typeof body === 'string') message = body;
    else if (body && typeof body === 'object') {
      const b = body as Record<string, unknown>;
      if (typeof b.message === 'string' || Array.isArray(b.message)) {
        message = b.message as string | string[];
      }
      if (typeof b.error === 'string') error = b.error;
    } else if (exception instanceof Error && status < 500) {
      message = exception.message;
    }

    const requestId =
      req.requestId ??
      currentReqId() ??
      (typeof req.headers['x-request-id'] === 'string'
        ? req.headers['x-request-id']
        : '') ??
      '';
    const path = (req.originalUrl ?? req.url ?? '').split('?')[0];

    if (status >= 500) {
      this.logger.error({
        reqId: requestId,
        statusCode: status,
        path,
        msg: 'request failed',
        err: exception instanceof Error ? exception.message : String(exception),
        stack: exception instanceof Error ? exception.stack : undefined,
      });
    } else {
      this.logger.warn({
        reqId: requestId,
        statusCode: status,
        path,
        msg: 'request rejected',
      });
    }

    res.status(status).json({
      statusCode: status,
      error,
      message,
      path,
      timestamp: new Date().toISOString(),
      requestId,
    });
  }
}
