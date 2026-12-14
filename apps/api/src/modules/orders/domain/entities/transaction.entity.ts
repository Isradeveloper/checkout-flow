import { PaymentProvider } from './payment-provider.entity.js';
import { TransactionStatus } from './transaction-status.entity.js';

export class Transaction {
  id: number;
  uid: string;
  paymentId: number;
  transactionStatusId: number;
  transactionTypeId: number;
  paymentProviderId: number;
  providerRef: string | null;
  installments: number;
  cardLast4: string | null;
  cardExpMonth: number | null;
  cardExpYear: number | null;
  createdAt: Date;
  updatedAt: Date;
  status: TransactionStatus;
  paymentProvider: PaymentProvider;
}