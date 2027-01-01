import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable, finalize } from 'rxjs';
import type { AuthUser } from '../../auth/jwt.strategy';
import { currentReqId, setContextUser } from '../request-context';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest<
      Request & { user?: AuthUser; requestId?: string }
    >();
    const res = http.getResponse<Response>();
    const reqId =
      currentReqId() ??
      req.requestId ??
      (typeof req.headers['x-request-id'] === 'string'
        ? req.headers['x-request-id']
        : undefined);

    if (req.user?.id) setContextUser(req.user.id);

    const started = Date.now();
    const path = (req.originalUrl ?? req.url ?? '').split('?')[0];

    this.logger.log({
      reqId,
      msg: 'request',
      method: req.method,
      url: path,
      userId: req.user?.id,
    });

    return next.handle().pipe(
      finalize(() => {
        this.logger.log({
          reqId,
          msg: 'response',
          method: req.method,
          url: path,
          statusCode: res.statusCode,
          durationMs: Date.now() - started,
          userId: req.user?.id,
        });
      }),
    );
  }
}
