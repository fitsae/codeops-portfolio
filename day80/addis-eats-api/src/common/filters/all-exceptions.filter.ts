import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';

interface ErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
  requestId: string | null;
}

interface BodyParserError { type: string; status?: number }
interface DatabaseError { code: string; meta?: Record<string, unknown> }
interface Mapped { status: number; error: string; message: string }

function isBodyParserError(e: unknown): e is BodyParserError {
  return typeof e === 'object' && e !== null && typeof (e as BodyParserError).type === 'string';
}

function isDatabaseError(e: unknown): e is DatabaseError {
  if (typeof e !== 'object' || e === null) return false;
  const code = (e as DatabaseError).code;
  return typeof code === 'string' && (/^P\d{4}$/.test(code) || /^\d{5}$/.test(code));
}

const CONFLICT = 'The write conflicted with another request. Please retry.';
const RULE = 'A business rule was violated';

// Prisma codes first. A SQLSTATE is read from the code itself or from meta.code on raw errors.
function mapDatabaseError(e: DatabaseError): Mapped | undefined {
  switch (e.code) {
    case 'P2002':
      return { status: 409, error: 'Conflict', message: `A record with this ${String(e.meta?.target ?? 'value')} already exists` };
    case 'P2003':
      return { status: 400, error: 'Bad Request', message: 'A referenced record does not exist' };
    case 'P2025':
      return { status: 404, error: 'Not Found', message: 'Record not found' };
    case 'P2004':
      return { status: 422, error: 'Unprocessable Entity', message: RULE };
    case 'P2034':
      return { status: 409, error: 'Conflict', message: CONFLICT };
  }
  const metaCode = e.meta?.code;
  const sqlState = typeof metaCode === 'string' ? metaCode : /^\d{5}$/.test(e.code) ? e.code : undefined;
  switch (sqlState) {
    case '23514':
      return { status: 422, error: 'Unprocessable Entity', message: RULE };
    case '23505':
      return { status: 409, error: 'Conflict', message: 'A record with this value already exists' };
    case '23503':
      return { status: 400, error: 'Bad Request', message: 'A referenced record does not exist' };
    case '40001':
    case '40P01':
      return { status: 409, error: 'Conflict', message: CONFLICT };
  }
  return undefined;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();
    const body = this.toBody(exception, req);
    if (body.statusCode >= 500) {
      // The stack goes to the server log only, never to the response.
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }
    res.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown, req: Request): ErrorBody {
    const common = {
      path: req.originalUrl,
      timestamp: new Date().toISOString(),
      requestId: typeof req.headers['x-request-id'] === 'string' ? req.headers['x-request-id'] : null,
    };

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();
      const obj = typeof response === 'object' && response !== null ? (response as Record<string, unknown>) : {};
      const message = (obj.message as string | string[] | undefined) ?? exception.message;
      const error = (obj.error as string | undefined) ?? HttpStatus[status] ?? 'Error';
      return { statusCode: status, error: String(error), message, ...common };
    }

    if (isBodyParserError(exception) && exception.type === 'entity.too.large') {
      return { statusCode: 413, error: 'Payload Too Large', message: 'Request body is larger than 10kb', ...common };
    }
    if (isBodyParserError(exception) && exception.type === 'entity.parse.failed') {
      return { statusCode: 400, error: 'Bad Request', message: 'Request body is not valid JSON', ...common };
    }

    if (isDatabaseError(exception)) {
      const mapped = mapDatabaseError(exception);
      if (mapped) {
        return { statusCode: mapped.status, error: mapped.error, message: mapped.message, ...common };
      }
    }

    return { statusCode: 500, error: 'Internal Server Error', message: 'Something went wrong', ...common };
  }
}