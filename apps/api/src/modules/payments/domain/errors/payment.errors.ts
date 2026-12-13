export const PaymentErrorCode = {
  CARD_INVALID: 'CARD_INVALID',
  PAYMENT_GATEWAY_FAILED: 'PAYMENT_GATEWAY_FAILED',
} as const;

export type PaymentErrorCode =
  (typeof PaymentErrorCode)[keyof typeof PaymentErrorCode];

export type PaymentError =
  | {
      code: typeof PaymentErrorCode.CARD_INVALID;
      message: string;
    }
  | {
      code: typeof PaymentErrorCode.PAYMENT_GATEWAY_FAILED;
      message: string;
    };

export const cardInvalid = (
  message = 'Card details are invalid',
): PaymentError => ({
  code: PaymentErrorCode.CARD_INVALID,
  message,
});

export const paymentGatewayFailed = (): PaymentError => ({
  code: PaymentErrorCode.PAYMENT_GATEWAY_FAILED,
  message: 'Payment gateway failed unexpectedly',
});
