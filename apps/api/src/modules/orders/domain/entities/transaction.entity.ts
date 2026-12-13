import { PaymentProvider } from './payment-provider.entity.js';
import { TransactionStatus } from './transaction-status.entity.js';

export class Transaction {
  id: number;
  uid: string;
  orderId: number;
  transactionStatusId: number;
  transactionTypeId: number;
  paymentProviderId: number;
  providerRef: string | null;
  idempotencyKey: string;
  requestHash: string;
  amount: number;
  currency: string;
  createdAt: Date;
  updatedAt: Date;
  status: TransactionStatus;
  paymentProvider: PaymentProvider;
}
