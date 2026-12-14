import { describe, expect, it } from 'vitest';
import { PaymentErrorCode } from '../../../../domain/errors/index.js';
import { mapWompiRequestErrorToPaymentError } from './wompi-api-error.js';
import { WompiRequestError } from './wompi.client.js';

describe('mapWompiRequestErrorToPaymentError', () => {
  it('maps HTTP 400 to CARD_INVALID and 422 to INPUT_VALIDATION_FAILED', () => {
    expect(
      mapWompiRequestErrorToPaymentError(new WompiRequestError(400)).code,
    ).toBe(PaymentErrorCode.CARD_INVALID);

    const validationError = mapWompiRequestErrorToPaymentError(
      new WompiRequestError(422),
    );
    expect(validationError.code).toBe(PaymentErrorCode.INPUT_VALIDATION_FAILED);
  });

  it('maps other HTTP statuses to PAYMENT_GATEWAY_FAILED with a generic message', () => {
    const serverError = mapWompiRequestErrorToPaymentError(new WompiRequestError(401));
    expect(serverError.code).toBe(PaymentErrorCode.PAYMENT_GATEWAY_FAILED);

    const unknownError = mapWompiRequestErrorToPaymentError(new WompiRequestError(0));
    expect(unknownError.code).toBe(PaymentErrorCode.PAYMENT_GATEWAY_FAILED);
  });

  it('maps HTTP 404 to TRANSACTION_NOT_FOUND', () => {
    expect(
      mapWompiRequestErrorToPaymentError(new WompiRequestError(404)).code,
    ).toBe(PaymentErrorCode.TRANSACTION_NOT_FOUND);
  });
});