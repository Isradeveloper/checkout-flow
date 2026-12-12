import { Prisma } from '#prisma';
import {
  ArgumentsHost,
  Catch,
  ConflictException,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import type { Response } from 'express';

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
  catch(exception: PrismaException, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const httpException = this.toHttpException(exception);
    const status = httpException.getStatus();

    response.status(status).json(httpException.getResponse());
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
