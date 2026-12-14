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
import type { PrismaException } from '../../infrastructure/prisma/is-prisma-exception.js';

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
    const summary = this.describePrismaException(exception);
    const line = `${path} → ${summary}`;

    if (status >= 500) {
      this.logger.error(line);
      return;
    }

    this.logger.warn(line);
  }

  private describePrismaException(exception: PrismaException): string {
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      const detail = this.knownRequestDetail(exception);
      return detail
        ? `Prisma ${exception.code}: ${detail}`
        : `Prisma ${exception.code}`;
    }

    if (exception instanceof Prisma.PrismaClientValidationError) {
      return `Prisma validation: ${this.compactMessage(exception.message)}`;
    }

    if (exception instanceof Prisma.PrismaClientInitializationError) {
      return `Prisma init ${exception.errorCode ?? 'unknown'}: ${this.compactMessage(exception.message)}`;
    }

    return `Prisma unexpected: ${this.compactMessage(exception.message)}`;
  }

  private knownRequestDetail(
    exception: Prisma.PrismaClientKnownRequestError,
  ): string | null {
    const fromMeta = this.detailFromMeta(exception.meta);
    if (fromMeta) {
      return fromMeta;
    }

    return this.compactMessage(exception.message);
  }

  private detailFromMeta(meta: Record<string, unknown> | undefined): string | null {
    if (!meta) {
      return null;
    }

    const model =
      typeof meta.modelName === 'string' ? meta.modelName : undefined;
    const column = this.findMetaString(meta, ['column', 'column_name']);
    const field = this.findMetaString(meta, ['field_name', 'field']);
    const table = this.findMetaString(meta, ['table', 'table_name']);
    const target = meta.target;

    if (column) {
      return model ? `${model}: column ${column} does not exist` : `column ${column} does not exist`;
    }

    if (field) {
      return model ? `${model}: invalid field ${field}` : `invalid field ${field}`;
    }

    if (table) {
      return `table ${table}`;
    }

    if (Array.isArray(target) && target.length > 0) {
      return `target ${target.join(', ')}`;
    }

    if (typeof target === 'string' && target.length > 0) {
      return `target ${target}`;
    }

    const cause = this.driverAdapterCause(meta);
    if (typeof cause?.originalMessage === 'string' && cause.originalMessage) {
      return cause.originalMessage;
    }

    return null;
  }

  private findMetaString(
    meta: Record<string, unknown>,
    keys: string[],
  ): string | null {
    for (const key of keys) {
      const value = meta[key];
      if (typeof value === 'string' && value.length > 0) {
        return value;
      }
    }

    const cause = this.driverAdapterCause(meta);
    if (!cause) {
      return null;
    }

    for (const key of keys) {
      const value = cause[key];
      if (typeof value === 'string' && value.length > 0) {
        return value;
      }
    }

    return null;
  }

  private driverAdapterCause(
    meta: Record<string, unknown>,
  ): Record<string, unknown> | null {
    const driverError = meta.driverAdapterError;
    if (!driverError || typeof driverError !== 'object') {
      return null;
    }

    const cause = (driverError as { cause?: unknown }).cause;
    if (!cause || typeof cause !== 'object') {
      return null;
    }

    return cause as Record<string, unknown>;
  }

  private compactMessage(message: string): string {
    const lines = message
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    return lines.at(-1) ?? message.trim();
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
