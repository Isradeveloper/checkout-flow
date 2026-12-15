import { describe, expect, it } from 'vitest';
import { PaymentErrorCode } from '../../../../domain/errors/index.js';
import { mapExternalGatewayRequestErrorToPaymentError } from './external-gateway-api-error.js';
import { ExternalGatewayRequestError } from './external-gateway.client.js';

describe('mapExternalGatewayRequestErrorToPaymentError', () => {
  it('maps HTTP 400 to CARD_INVALID and 422 to INPUT_VALIDATION_FAILED', () => {
    expect(
      mapExternalGatewayRequestErrorToPaymentError(new ExternalGatewayRequestError(400)).code,
    ).toBe(PaymentErrorCode.CARD_INVALID);

    const validationError = mapExternalGatewayRequestErrorToPaymentError(
      new ExternalGatewayRequestError(422),
    );
    expect(validationError.code).toBe(PaymentErrorCode.INPUT_VALIDATION_FAILED);
  });

  it('maps other HTTP statuses to PAYMENT_GATEWAY_FAILED with a generic message', () => {
    const serverError = mapExternalGatewayRequestErrorToPaymentError(new ExternalGatewayRequestError(401));
    expect(serverError.code).toBe(PaymentErrorCode.PAYMENT_GATEWAY_FAILED);

    const unknownError = mapExternalGatewayRequestErrorToPaymentError(new ExternalGatewayRequestError(0));
    expect(unknownError.code).toBe(PaymentErrorCode.PAYMENT_GATEWAY_FAILED);
  });

  it('maps HTTP 404 to TRANSACTION_NOT_FOUND', () => {
    expect(
      mapExternalGatewayRequestErrorToPaymentError(new ExternalGatewayRequestError(404)).code,
    ).toBe(PaymentErrorCode.TRANSACTION_NOT_FOUND);
  });
});