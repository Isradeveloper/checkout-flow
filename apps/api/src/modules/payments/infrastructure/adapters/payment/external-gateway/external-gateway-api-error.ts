import { Logger } from '@nestjs/common';
import {
  cardInvalid,
  paymentGatewayFailed,
  inputValidationFailed,
  transactionNotFound,
  type PaymentError,
} from '../../../../domain/errors/index.js';
import type { ExternalGatewayRequestError } from './external-gateway.client.js';

const logExternalGatewayError = (label: string, error: ExternalGatewayRequestError): void => {
  Logger.error(`${label}: ${error.message}`, {
    status: error.status,
    type: error.body?.type,
    reason: error.body?.reason,
    messages: error.body?.messages,
    raw: error.rawResponse,
  });
};

export const mapExternalGatewayRequestErrorToPaymentError = (
  error: ExternalGatewayRequestError,
): PaymentError => {
  switch (error.status) {
    case 400:
      logExternalGatewayError('ExternalGateway card invalid', error);
      return cardInvalid();
    case 401:
      logExternalGatewayError('ExternalGateway unauthorized', error);
      return paymentGatewayFailed();
    case 404:
      logExternalGatewayError('ExternalGateway transaction not found', error);
      return transactionNotFound();
    case 422:
      logExternalGatewayError('ExternalGateway validation error', error);
      return inputValidationFailed();
    default:
      logExternalGatewayError('ExternalGateway request failed', error);
      return paymentGatewayFailed();
  }
};