import { Prisma } from '#prisma';
import {
  ArgumentsHost,
  Catch,
  ConflictException,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { Request, Response } from 'express';

type PrismaException =
  | Prisma.PrismaClientKnownRequestError
  | Prisma.PrismaClientValidationError
  | Prisma.PrismaClientInitializationError
  | Prisma.PrismaClientUnknownRequestError
  | Prisma.PrismaClientRustPanicError;

const UNIQUE_CONSTRAINT = 'P2002';
const RECORD_NOT_FOUND = 'P2025';
const FOREIGN_KEY_CONSTRAINT = 'P2003';
const RELATED_RECORD_NOT_FOUND = 'P2014';

@Catch(
  Prisma.PrismaClientKnownRequestError,
  Prisma.PrismaClientValidationError,
  Prisma.PrismaClientInitializationError,
  Prisma.PrismaClientUnknownRequestError,
  Prisma.PrismaClientRustPanicError,
)
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: PrismaException, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const httpException = this.toHttpException(exception);
    const status = httpException.getStatus();

    this.logPrismaException(exception, request, status);

    response.status(status).json(httpException.getResponse());
  }

  private logPrismaException(
    exception: PrismaException,
    request: Request,
    status: number,
  ): void {
    const path = `${request.method} ${request.originalUrl ?? request.url}`;
    const details = this.describePrismaException(exception);

    if (status >= 500) {
      this.logger.error(
        `${path} → ${details.summary}`,
        exception.stack,
      );
      if (details.meta) {
        this.logger.error(`Prisma meta: ${JSON.stringify(details.meta)}`);
      }
      return;
    }

    this.logger.warn(`${path} → ${details.summary}`);
    if (details.meta) {
      this.logger.warn(`Prisma meta: ${JSON.stringify(details.meta)}`);
    }
  }

  private describePrismaException(exception: PrismaException): {
    summary: string;
    meta?: unknown;
  } {
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return {
        summary: `Prisma ${exception.code}: ${exception.message}`,
        meta: exception.meta,
      };
    }

    if (exception instanceof Prisma.PrismaClientValidationError) {
      return { summary: `Prisma validation: ${exception.message}` };
    }

    if (exception instanceof Prisma.PrismaClientInitializationError) {
      return {
        summary: `Prisma init ${exception.errorCode ?? 'unknown'}: ${exception.message}`,
      };
    }

    return { summary: `Prisma unexpected: ${exception.message}` };
  }

  private toHttpException(exception: PrismaException): HttpException {
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.fromKnownRequestError(exception);
    }

    if (exception instanceof Prisma.PrismaClientValidationError) {
      return new HttpException(
        {
          statusCode: HttpStatus.BAD_REQUEST,
          error: 'Bad Request',
          message: 'Invalid database query',
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    if (exception instanceof Prisma.PrismaClientInitializationError) {
      return new InternalServerErrorException('Database connection failed');
    }

    return new InternalServerErrorException('Unexpected database error');
  }

  private fromKnownRequestError(
    exception: Prisma.PrismaClientKnownRequestError,
  ): HttpException {
    switch (exception.code) {
      case UNIQUE_CONSTRAINT:
        return new ConflictException(this.uniqueConstraintMessage(exception));
      case RECORD_NOT_FOUND:
      case RELATED_RECORD_NOT_FOUND:
        return new NotFoundException('Record not found');
      case FOREIGN_KEY_CONSTRAINT:
        return new ConflictException('Related record constraint violated');
      default:
        // Keep client body generic; details go to logs (e.g. P2022 missing column).
        return new InternalServerErrorException('Database request failed');
    }
  }

  private uniqueConstraintMessage(
    exception: Prisma.PrismaClientKnownRequestError,
  ): string {
    const target = exception.meta?.target;

    if (Array.isArray(target) && target.length > 0) {
      return `Unique constraint failed on: ${target.join(', ')}`;
    }

    if (typeof target === 'string' && target.length > 0) {
      return `Unique constraint failed on: ${target}`;
    }

    return 'Unique constraint failed';
  }
}
