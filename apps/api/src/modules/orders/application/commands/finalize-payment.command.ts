import type { OrderStatusCode, TransactionStatusCode } from '@checkout-flow/catalog';

export type FinalizePaymentCommand = {
  transactionId: number;
  orderId: number;
  providerRef: string;
  transactionStatusCode: Extract<
    TransactionStatusCode,
    'APPROVED' | 'DECLINED' | 'ERROR'
  >;
  orderStatusCode: Extract<OrderStatusCode, 'PAID' | 'FAILED'>;
};
