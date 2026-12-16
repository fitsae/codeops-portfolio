import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';
import { REQUEST_ID_HEADER } from '../middleware/request-id.middleware';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle(); // socket messages are logged by the gateway
    }
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    const started = Date.now();
    const handler = context.getHandler().name;
    const idHeader = req.headers[REQUEST_ID_HEADER];
    const requestId = typeof idHeader === 'string' ? idHeader : 'unknown';

    const log = (status: number, outcome: 'success' | 'failure'): void => {
      const duration = Date.now() - started;
      this.logger.log(
        `${req.method} ${req.originalUrl} handler=${handler} outcome=${outcome} status=${status} duration=${duration}ms requestId=${requestId}`,
      );
    };

    return next.handle().pipe(
      tap({
        next: () => log(res.statusCode, 'success'),
        error: (err: unknown) =>
          log(err instanceof HttpException ? err.getStatus() : 500, 'failure'),
      }),
    );
  }
}
