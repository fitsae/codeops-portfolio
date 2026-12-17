import { randomUUID } from 'node:crypto';
import type { Params } from 'nestjs-pino';
import { currentReqId } from './common/request-context';

export function loggerOptions(): Params {
  return {
    pinoHttp: {
      level: process.env.LOG_LEVEL ?? 'info',
      autoLogging: false,
      genReqId: (req: any, res: any) => {
        const existing =
          req.requestId ?? req.id ?? req.headers?.['x-request-id'];
        const id =
          typeof existing === 'string' && existing ? existing : randomUUID();
        res.setHeader('x-request-id', id);
        return id;
      },
      customProps: () => {
        const reqId = currentReqId();
        return reqId ? { reqId } : {};
      },
      mixin: () => {
        const reqId = currentReqId();
        return reqId ? { reqId } : {};
      },
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'res.headers["set-cookie"]',
          'password',
          'passwordHash',
          'hash',
          'refreshToken',
          'accessToken',
          'token',
          '*.password',
          '*.passwordHash',
          '*.refreshToken',
          '*.accessToken',
          '*.token',
          '*.email',
          '*.phone',
          'email',
          'phone',
        ],
        censor: '[redacted]',
      },
      serializers: {
        req: (req: any) => ({
          method: req.method,
          url: (req.url ?? '').split('?')[0],
        }),
        res: (res: any) => ({ statusCode: res.statusCode }),
      },
    },
  };
}
