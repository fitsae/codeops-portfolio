import { IncomingMessage } from 'node:http';
import { Params } from 'nestjs-pino';

type RequestWithBody = IncomingMessage & { body?: unknown };

export const REDACTED_PATHS = [
  'req.headers.authorization',
  'req.headers["x-api-key"]',
  'req.headers.cookie',
  'body.phone',
  'body.phoneNumber',
  'body.password',
  'body.refreshToken',
  'body.accessToken',
  'body.email',
];

export function loggerOptions(): Params {
  const isDevelopment = process.env.NODE_ENV === 'development';
  return {
    pinoHttp: {
      level: process.env.LOG_LEVEL ?? 'info',
      redact: { paths: REDACTED_PATHS, censor: '[REDACTED]' },
      // Logs the body so redaction can be proven. Remove before real orders go live.
      customProps: (req: RequestWithBody) => ({ body: req.body }),
      transport: isDevelopment
        ? { target: 'pino-pretty', options: { singleLine: true } }
        : undefined,
    },
  };
}
