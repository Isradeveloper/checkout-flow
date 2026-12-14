import type { TransactionStatusCode } from '@checkout-flow/catalog';

export type ChargePaymentCommand = {
  reference: string;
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
};
