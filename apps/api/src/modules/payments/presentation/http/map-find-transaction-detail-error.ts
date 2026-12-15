import {
  ConflictException,
  HttpException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { mapOrderErrorToHttp } from '../../../orders/presentation/http/map-order-error.js';
import type { FindTransactionDetailError } from '../../application/use-cases/find-transaction-detail-by-uid.use-case.js';
import {
  PaymentErrorCode,
  type PaymentError,
} from '../../domain/errors/index.js';

const isPaymentError = (
  error: FindTransactionDetailError,
): error is PaymentError =>
  error.code === PaymentErrorCode.CARD_INVALID ||
  error.code === PaymentErrorCode.INPUT_VALIDATION_FAILED ||
  error.code === PaymentErrorCode.TRANSACTION_NOT_FOUND ||
  error.code === PaymentErrorCode.PAYMENT_GATEWAY_FAILED;

export const mapFindTransactionDetailErrorToHttp = (
  error: FindTransactionDetailError,
): HttpException => {
  if (!isPaymentError(error)) {
    return mapOrderErrorToHttp(error);
  }

  switch (error.code) {
    case PaymentErrorCode.TRANSACTION_NOT_FOUND:
      return new NotFoundException({
        message: error.message,
        code: error.code,
      });
    case PaymentErrorCode.CARD_INVALID:
      return new NotFoundException({
        message: error.message,
        code: error.code,
      });
    case PaymentErrorCode.INPUT_VALIDATION_FAILED:
      return new ConflictException({
        message: error.message,
        code: error.code,
      });
    case PaymentErrorCode.PAYMENT_GATEWAY_FAILED:
      return new InternalServerErrorException({
        message: error.message,
        code: error.code,
      });
    default: {
      const exhaustiveCheck: never = error;
      return new InternalServerErrorException(
        `Unhandled payment error: ${JSON.stringify(exhaustiveCheck)}`,
      );
    }
  }
};
