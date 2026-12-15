export const PaymentProviderCode = {
  FAKE: 'FAKE',
  EXTERNAL_GATEWAY: 'EXTERNAL_GATEWAY',
} as const;

export type PaymentProviderCode =
  (typeof PaymentProviderCode)[keyof typeof PaymentProviderCode];

export const PAYMENT_PROVIDERS = [
  {
    code: PaymentProviderCode.FAKE,
    name: 'Fake',
  },
  {
    code: PaymentProviderCode.EXTERNAL_GATEWAY,
    name: 'ExternalGateway',
  },
] as const;
