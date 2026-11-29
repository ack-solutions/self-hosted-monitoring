import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { ApiErrorBody } from '@shm/shared';
import type { Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('HttpExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const body = this.toBody(exception);
    if (!(exception instanceof HttpException)) {
      this.logger.error(
        exception instanceof Error ? (exception.stack ?? exception.message) : String(exception),
      );
    } else if (body.statusCode >= 500) {
      this.logger.warn(`${body.statusCode}: ${body.message}`);
    }
    response.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown): ApiErrorBody {
    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const raw = exception.getResponse();
      const error = HttpStatus[statusCode]?.replaceAll('_', ' ').toLowerCase() ?? 'error';
      if (typeof raw === 'object' && raw !== null) {
        const message = (raw as { message?: unknown }).message;
        if (Array.isArray(message)) {
          return {
            statusCode,
            error: capitalise(error),
            message: 'Some fields are not valid.',
            details: message.map(String),
          };
        }
        if (typeof message === 'string') {
          return { statusCode, error: capitalise(error), message };
        }
      }
      return {
        statusCode,
        error: capitalise(error),
        message: typeof raw === 'string' ? raw : exception.message,
      };
    }
    return {
      statusCode: 500,
      error: 'Internal server error',
      message: 'An unexpected error occurred. Please try again.',
    };
  }
}

function capitalise(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
