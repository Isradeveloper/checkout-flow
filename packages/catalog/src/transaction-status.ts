export const TransactionStatusCode = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  APPROVED: 'APPROVED',
  DECLINED: 'DECLINED',
  VOIDED: 'VOIDED',
  ERROR: 'ERROR',
} as const;

export type TransactionStatusCode =
  (typeof TransactionStatusCode)[keyof typeof TransactionStatusCode];

export const TRANSACTION_STATUSES = [
  {
    code: TransactionStatusCode.PENDING,
    name: 'Pending',
    badgeColor: 'bg-amber-500',
  },
  {
    code: TransactionStatusCode.PROCESSING,
    name: 'Processing',
    badgeColor: 'bg-blue-500',
  },
  {
    code: TransactionStatusCode.APPROVED,
    name: 'Approved',
    badgeColor: 'bg-green-500',
  },
  {
    code: TransactionStatusCode.DECLINED,
    name: 'Declined',
    badgeColor: 'bg-red-500',
  },
  {
    code: TransactionStatusCode.VOIDED,
    name: 'Voided',
    badgeColor: 'bg-gray-500',
  },
  {
    code: TransactionStatusCode.ERROR,
    name: 'Error',
    badgeColor: 'bg-red-500',
  },
] as const;
