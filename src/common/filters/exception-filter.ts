import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { AppException } from '../exceptions/app-exception';
import { Response } from 'express';
import { QueryFailedError } from 'typeorm';

@Catch()
export class AppExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AppExceptionsFilter.name);

  catch(exception: Error, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest();

    const isHttp = exception instanceof HttpException;
    if (isHttp) {
      let message;
      const repsonse = exception.getResponse();
      if (repsonse instanceof Object) {
        const messages = (repsonse as any).message;
        if (typeof messages === 'string') {
          message = messages;
        } else if (messages instanceof Array) {
          message = messages.join(', ');
        }
      } else {
        message = repsonse;
      }
      this.logger.error(
        `Fail calling api, Method: ${req.method}, Url: ${req.url}, Message: ${message}`,
      );
      const status = exception.getStatus();
      res.status(status).json({
        code: status,
        data: null,
        message: message,
      });
      return;
    }

    const isAppException = exception instanceof AppException;
    if (isAppException) {
      this.logger.error(
        `App exception, Code: ${exception.getCode()}, Message: ${exception.message}`,
      );
      res.status(exception.getStatus()).json({
        code: exception.getCode(),
        data: null,
        message: exception.message,
      });
      return;
    }

    const isQueryFailedError = exception instanceof QueryFailedError;
    if (isQueryFailedError) {
      this.logger.error(`Query failed error: Message ${exception.message}`);
      res.status(400).json({
        code: 400,
        data: null,
        message: `Query failed error, Message: ${exception.message}`,
      });
      return;
    }

    this.logger.error(`Internal server error: ${exception.message}`);

    res.status(500).json({
      code: 500,
      data: null,
      message: 'Internal server error',
    });
  }
}
