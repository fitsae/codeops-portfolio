import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Request, Response } from 'express';

/**
 * Translate HTTP status to a customer-safe default message.
 * Used when the exception doesn't carry a useful message of its own
 * (e.g., an unhandled TypeError must NEVER leak its message).
 */
const TRANSLATE: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'Request could not be processed',
  [HttpStatus.UNAUTHORIZED]: 'Sign in required',
  [HttpStatus.FORBIDDEN]: 'You do not have access to this resource',
  [HttpStatus.NOT_FOUND]: 'Resource not found',
  [HttpStatus.CONFLICT]: 'Request conflicts with current state',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'Request could not be processed',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'Something went wrong on our side',
};

interface ErrorBody {
  statusCode: number;
  message: string | string[];
  path: string;
  timestamp: string;
  requestId: string;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { status, message } = this.classify(exception);

    // 5xx are logged internally — never reflected to the client
    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} → ${status}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const body: ErrorBody = {
      statusCode: status,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
      requestId: randomUUID(),
    };

    response.status(status).json(body);
  }

  private classify(exception: unknown): {
    status: number;
    message: string | string[];
  } {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const raw = exception.getResponse();

      if (typeof raw === 'object' && raw !== null) {
        const r = raw as Record<string, unknown>;

        // class-validator reports an array of messages
        if (Array.isArray(r.message)) {
          return { status, message: r.message as string[] };
        }
        if (typeof r.message === 'string') {
          return { status, message: r.message };
        }
        if (typeof r.error === 'string') {
          return { status, message: r.error };
        }
      }

      if (typeof raw === 'string') {
        return { status, message: raw };
      }

      return { status, message: TRANSLATE[status] ?? exception.message };
    }

    // Non-HttpException (TypeError, ReferenceError, thrown string, etc.)
    // Always a generic 500. Never leak internals.
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: TRANSLATE[HttpStatus.INTERNAL_SERVER_ERROR],
    };
  }
}
