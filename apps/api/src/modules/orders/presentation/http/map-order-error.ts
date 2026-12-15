import {
  BadRequestException,
  ConflictException,
  HttpException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import {
  OrderErrorCode,
  type OrderError,
} from '../../domain/errors/index.js';

export const mapOrderErrorToHttp = (error: OrderError): HttpException => {
  switch (error.code) {
    case OrderErrorCode.ITEMS_INVALID:
      return new ConflictException({
        message: error.message,
        code: error.code,
        issues: error.issues,
      });
    case OrderErrorCode.IDEMPOTENCY_KEY_REUSED:
      return new ConflictException({
        message: error.message,
        code: error.code,
      });
    case OrderErrorCode.TRANSACTION_NOT_FOUND:
    case OrderErrorCode.ORDER_NOT_FOUND:
      return new NotFoundException({
        message: error.message,
        code: error.code,
      });
    case OrderErrorCode.INVALID_PAGINATION:
      return new BadRequestException({
        message: error.message,
        code: error.code,
      });
    case OrderErrorCode.TRANSACTION_NOT_PAYABLE:
      return new ConflictException({
        message: error.message,
        code: error.code,
      });
    case OrderErrorCode.PERSISTENCE_FAILED:
    case OrderErrorCode.ORDER_STATUS_NOT_FOUND:
    case OrderErrorCode.TRANSACTION_STATUS_NOT_FOUND:
    case OrderErrorCode.TRANSACTION_TYPE_NOT_FOUND:
    case OrderErrorCode.PAYMENT_PROVIDER_NOT_FOUND:
      return new InternalServerErrorException(error.message);
    default: {
      const exhaustiveCheck: never = error;
      return new InternalServerErrorException(
        `Unhandled order error: ${JSON.stringify(exhaustiveCheck)}`,
      );
    }
  }
};
