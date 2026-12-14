import { Logger } from '@nestjs/common';
import {
  cardInvalid,
  paymentGatewayFailed,
  inputValidationFailed,
  transactionNotFound,
  type PaymentError,
} from '../../../../domain/errors/index.js';
import type { WompiRequestError } from './wompi.client.js';

const logWompiError = (label: string, error: WompiRequestError): void => {
  Logger.error(`${label}: ${error.message}`, {
    status: error.status,
    type: error.body?.type,
    reason: error.body?.reason,
    messages: error.body?.messages,
    raw: error.rawResponse,
  });
};

export const mapWompiRequestErrorToPaymentError = (
  error: WompiRequestError,
): PaymentError => {
  switch (error.status) {
    case 400:
      logWompiError('Wompi card invalid', error);
      return cardInvalid();
    case 401:
      logWompiError('Wompi unauthorized', error);
      return paymentGatewayFailed();
    case 404:
      logWompiError('Wompi transaction not found', error);
      return transactionNotFound();
    case 422:
      logWompiError('Wompi validation error', error);
      return inputValidationFailed();
    default:
      logWompiError('Wompi request failed', error);
      return paymentGatewayFailed();
  }
};