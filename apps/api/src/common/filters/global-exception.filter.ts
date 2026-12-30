import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

import { RequestWithCorrelationId } from '../middleware/request-logger.middleware';

interface HttpExceptionBody {
  message?: string | string[];
  error?: string;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<RequestWithCorrelationId>();
    const response = context.getResponse<Response>();
    const correlationId = request.correlationId ?? 'unknown';
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    let message: string | string[] =
      status === HttpStatus.INTERNAL_SERVER_ERROR
        ? 'Internal server error'
        : 'Request failed';
    let error =
      status === HttpStatus.INTERNAL_SERVER_ERROR
        ? 'Internal Server Error'
        : 'Request Error';

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      if (status === HttpStatus.SERVICE_UNAVAILABLE) {
        message = 'Service temporarily unavailable';
        error = 'Service Unavailable';
      }
      const details =
        typeof exception === 'object' && exception !== null
          ? (exception as { code?: unknown; constructor?: { name?: string } })
          : undefined;
      const diagnosticCode =
        typeof details?.code === 'string' && /^P\d{4}$/.test(details.code)
          ? details.code
          : undefined;
      this.logger.error(
        JSON.stringify({
          event: 'http.server_error',
          correlationId,
          method: request.method,
          path: request.path,
          status,
          errorType:
            exception instanceof Error
              ? exception.name
              : details?.constructor?.name ?? typeof exception,
          ...(diagnosticCode ? { diagnosticCode } : {}),
        }),
      );
    } else if (exception instanceof HttpException) {
      const exceptionResponse = exception.getResponse();
      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else {
        const body = exceptionResponse as HttpExceptionBody;
        if (typeof body.message === 'string' || Array.isArray(body.message)) {
          message = body.message;
        }
        if (typeof body.error === 'string') {
          error = body.error;
        }
      }
    }

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.path,
      correlationId,
      error,
      message,
    });
  }
}
