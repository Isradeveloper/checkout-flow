import type { TransactionStatusCode } from '@checkout-flow/catalog';

export type ChargeCardInput = {
  number: string;
  holderName: string;
  expMonth: number;
  expYear: number;
  cvv: string;
};

export type ChargePaymentCommand = {
  reference: string;
  amount: number;
  currency: string;
  card: ChargeCardInput;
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
