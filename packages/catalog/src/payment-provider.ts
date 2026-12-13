export const PaymentProviderCode = {
  WOMPI: 'WOMPI',
} as const;

export type PaymentProviderCode =
  (typeof PaymentProviderCode)[keyof typeof PaymentProviderCode];

export const PAYMENT_PROVIDERS = [
  {
    code: PaymentProviderCode.WOMPI,
    name: 'Wompi',
  },
] as const;
