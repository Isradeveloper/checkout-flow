import type { OrderStatusCode, TransactionStatusCode } from '@checkout-flow/catalog';

export type DeliverySnapshot = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string | null;
  zip: string | null;
  country: string | null;
};

export type FinalizePaymentCommand = {
  transactionId: number;
  orderId: number;
  providerRef: string;
  transactionStatusCode: Extract<
    TransactionStatusCode,
    'APPROVED' | 'DECLINED' | 'ERROR'
  >;
  orderStatusCode: Extract<OrderStatusCode, 'PAID' | 'FAILED'>;
  /** Required when finalizing as PAID — creates the Delivery row. */
  delivery?: DeliverySnapshot;
};
