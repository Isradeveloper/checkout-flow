import { Transaction } from './transaction.entity.js';

export class Payment {
  id: number;
  uid: string;
  orderId: number;
  amount: number;
  currency: string;
  idempotencyKey: string;
  requestHash: string;
  createdAt: Date;
  updatedAt: Date;
  /** Charge attempts of this payment. Populated on read paths (order detail / paid list). */
  transactions?: Transaction[];
}
