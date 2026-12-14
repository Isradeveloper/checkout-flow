import {
  BadRequestException,
  ConflictException,
  HttpException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { mapOrderErrorToHttp } from '../../../orders/presentation/http/map-order-error.js';
import {
  PaymentErrorCode,
  type PaymentError,
} from '../../domain/errors/index.js';
import type { PayTransactionError } from '../../application/use-cases/pay-transaction.use-case.js';

const isPaymentError = (error: PayTransactionError): error is PaymentError =>
  error.code === PaymentErrorCode.CARD_INVALID ||
  error.code === PaymentErrorCode.INPUT_VALIDATION_FAILED ||
  error.code === PaymentErrorCode.TRANSACTION_NOT_FOUND ||
  error.code === PaymentErrorCode.PAYMENT_GATEWAY_FAILED;

const mapPaymentErrorToHttp = (error: PaymentError): HttpException => {
  switch (error.code) {
    case PaymentErrorCode.TRANSACTION_NOT_FOUND:
      return new NotFoundException({
        message: error.message,
        code: error.code,
      });
    case PaymentErrorCode.CARD_INVALID:
      return new BadRequestException({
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
      const exhaustiveCheck: never = error as never;
      return new InternalServerErrorException(
        `Unhandled payment error: ${JSON.stringify(exhaustiveCheck)}`,
      );
    }
  }
};

export const mapPayErrorToHttp = (
  error: PayTransactionError,
): HttpException => {
  if (isPaymentError(error)) {
    return mapPaymentErrorToHttp(error);
  }

  return mapOrderErrorToHttp(error);
};
