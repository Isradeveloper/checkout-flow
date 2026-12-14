import type { Order } from '../entities/order.entity.js';
import type { Payment } from '../entities/payment.entity.js';
import type { Transaction } from '../entities/transaction.entity.js';

export type CreatePendingOrderResponse = {
  order: Order;
  payment: Payment;
  transaction: Transaction;
  replayed: boolean;
};