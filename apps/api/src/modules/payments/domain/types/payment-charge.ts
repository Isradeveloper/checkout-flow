import type { TransactionStatusCode } from '@checkout-flow/catalog';

export type ChargePaymentCommand = {
  reference: string;
  /** ExternalGateway transaction id from a prior attempt; used to reconcile duplicate reference errors. */
  existingProviderRef?: string | null;
  amount: number;
  currency: string;
  cardToken: string;
  installments: number;
  acceptanceToken: string;
  acceptPersonalAuth: string;
  customerEmail: string;
};

export type PaymentChargeStatus = Extract<
  TransactionStatusCode,
  'APPROVED' | 'DECLINED' | 'ERROR'
>;

export type PaymentChargeResult = {
  status: PaymentChargeStatus;
  providerRef: string;
  message: string;
  /** Masked card metadata returned by the provider — never PAN/CVV. */
  cardLast4?: string | null;
  cardExpMonth?: number | null;
  cardExpYear?: number | null;
};
