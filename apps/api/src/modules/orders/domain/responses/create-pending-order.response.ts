import type { Order } from '../entities/order.entity.js';
import type { Transaction } from '../entities/transaction.entity.js';

export type CreatePendingOrderResponse = {
  order: Order;
  transaction: Transaction;
  replayed: boolean;
};
