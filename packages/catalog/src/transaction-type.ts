export const TransactionTypeCode = {
  PAYMENT: 'PAYMENT',
  REFUND: 'REFUND',
} as const;

export type TransactionTypeCode =
  (typeof TransactionTypeCode)[keyof typeof TransactionTypeCode];

export const TRANSACTION_TYPES = [
  {
    code: TransactionTypeCode.PAYMENT,
    name: 'Payment',
  },
  {
    code: TransactionTypeCode.REFUND,
    name: 'Refund',
  },
] as const;
