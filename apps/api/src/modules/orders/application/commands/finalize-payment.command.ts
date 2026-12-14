import type {
  OrderStatusCode,
  PaymentProviderCode,
  TransactionStatusCode,
} from '@checkout-flow/catalog';

export type DeliverySnapshot = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  identificationTypeCode: string;
  identificationNumber: string;
  address: string;
  city: string;
  state: string | null;
  zip: string | null;
  country: string | null;
};

export type FinalizePaymentCardSnapshot = {
  installments: number;
  cardLast4: string | null;
  cardExpMonth: number | null;
  cardExpYear: number | null;
};

export type FinalizePaymentCommand = {
  transactionId: number;
  orderId: number;
  paymentProviderCode: PaymentProviderCode;
  providerRef: string;
  transactionStatusCode: Extract<
    TransactionStatusCode,
    'APPROVED' | 'DECLINED' | 'ERROR'
  >;
  orderStatusCode: Extract<OrderStatusCode, 'PAID' | 'FAILED'>;
  /** Required when finalizing as PAID — creates the Delivery row. */
  delivery?: DeliverySnapshot;
  /** Masked card metadata — never PAN/CVV. */
  card: FinalizePaymentCardSnapshot;
};
