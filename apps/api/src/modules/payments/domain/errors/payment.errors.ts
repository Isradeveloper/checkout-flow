export const PaymentErrorCode = {
  CARD_INVALID: 'CARD_INVALID',
  INPUT_VALIDATION_FAILED: 'INPUT_VALIDATION_FAILED',
  PAYMENT_GATEWAY_FAILED: 'PAYMENT_GATEWAY_FAILED',
  TRANSACTION_NOT_FOUND: 'TRANSACTION_NOT_FOUND',
} as const;

export type PaymentErrorCode =
  (typeof PaymentErrorCode)[keyof typeof PaymentErrorCode];

export type PaymentError =
  | {
      code: typeof PaymentErrorCode.CARD_INVALID;
      message: string;
    }
  | {
      code: typeof PaymentErrorCode.INPUT_VALIDATION_FAILED;
      message: string;
    }
  | {
      code: typeof PaymentErrorCode.PAYMENT_GATEWAY_FAILED;
      message: string;
    }
  | {
      code: typeof PaymentErrorCode.TRANSACTION_NOT_FOUND;
      message: string;
    };

export const cardInvalid = (
  message = 'Card details are invalid',
): PaymentError => ({
  code: PaymentErrorCode.CARD_INVALID,
  message,
});

export const inputValidationFailed = (
  message = 'An error occurred while validating the transaction',
): PaymentError => ({
  code: PaymentErrorCode.INPUT_VALIDATION_FAILED,
  message,
});

export const paymentGatewayFailed = (
  message = 'Payment gateway failed unexpectedly',
): PaymentError => ({
  code: PaymentErrorCode.PAYMENT_GATEWAY_FAILED,
  message,
});

export const transactionNotFound = (
  message = 'Transaction not found',
): PaymentError => ({
  code: PaymentErrorCode.TRANSACTION_NOT_FOUND,
  message,
});
