export const PaymentProviderCode = {
  FAKE: 'FAKE',
  WOMPI: 'WOMPI',
} as const;

export type PaymentProviderCode =
  (typeof PaymentProviderCode)[keyof typeof PaymentProviderCode];

export const PAYMENT_PROVIDERS = [
  {
    code: PaymentProviderCode.FAKE,
    name: 'Fake',
  },
  {
    code: PaymentProviderCode.WOMPI,
    name: 'Wompi',
  },
] as const;
