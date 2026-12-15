import type { Delivery } from '../entities/delivery.entity.js';
import type { Order } from '../entities/order.entity.js';
import type { OrderCustomer } from '../entities/order-customer.entity.js';
import type { Payment } from '../entities/payment.entity.js';

export type OrderDetailResponse = {
  order: Order;
  customer: OrderCustomer;
  payment: Payment | null;
  delivery: Delivery | null;
};
