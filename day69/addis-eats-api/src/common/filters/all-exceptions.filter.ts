import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

interface ErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
  requestId: string | null;
}

// Errors thrown by the body parser carry a `type` field, not an HttpException.
interface BodyParserError {
  type: string;
  status?: number;
}

function isBodyParserError(e: unknown): e is BodyParserError {
  return (
    typeof e === 'object' &&
    e !== null &&
    'type' in e &&
    typeof (e as BodyParserError).type === 'string'
  );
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
      this.logger.error(
        exception instanceof Error ? exception.stack : String(exception),
      );
    }
    res.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown, req: Request): ErrorBody {
    const common = {
      path: req.originalUrl,
      timestamp: new Date().toISOString(),
      requestId:
        typeof req.headers['x-request-id'] === 'string'
          ? req.headers['x-request-id']
          : null,
    };

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();
      const obj =
        typeof response === 'object' && response !== null
          ? (response as Record<string, unknown>)
          : {};
      const message =
        (obj.message as string | string[] | undefined) ?? exception.message;
      const error =
        (obj.error as string | undefined) ?? HttpStatus[status] ?? 'Error';
      return { statusCode: status, error: String(error), message, ...common };
    }

    if (isBodyParserError(exception) && exception.type === 'entity.too.large') {
      return {
        statusCode: 413,
        error: 'Payload Too Large',
        message: 'Request body is larger than 10kb',
        ...common,
      };
    }
    if (
      isBodyParserError(exception) &&
      exception.type === 'entity.parse.failed'
    ) {
      return {
        statusCode: 400,
        error: 'Bad Request',
        message: 'Request body is not valid JSON',
        ...common,
      };
    }

    return {
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Something went wrong',
      ...common,
    };
  }
}
