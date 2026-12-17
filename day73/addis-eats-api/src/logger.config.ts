import { IncomingMessage } from 'node:http';
import { Params } from 'nestjs-pino';
import { config } from './config/config';

type RequestWithBody = IncomingMessage & { body?: unknown };

export const REDACTED_PATHS = [
  'req.headers.authorization',
  'req.headers["x-api-key"]',
  'req.headers.cookie',
  'body.phone',
  'body.phoneNumber',
  'body.email',
  'body.password',
  'body.refreshToken',
  'body.accessToken',
];

export function loggerOptions(): Params {
  const isDevelopment = config.NODE_ENV === 'development';
  return {
    pinoHttp: {
      level: config.LOG_LEVEL,
      redact: { paths: REDACTED_PATHS, censor: '[REDACTED]' },
      // Logs the body so redaction can be proven. Remove before real orders go live.
      customProps: (req: RequestWithBody) => ({ body: req.body }),
      transport: isDevelopment
        ? { target: 'pino-pretty', options: { singleLine: true } }
        : undefined,
    },
  };
}