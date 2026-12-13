import { OrderItem } from './order-item.entity.js';
import { OrderStatus } from './order-status.entity.js';

export class Order {
  id: number;
  uid: string;
  number: string;
  customerId: number;
  orderStatusId: number;
  subtotal: number;
  baseFee: number;
  deliveryFee: number;
  discount: number;
  tax: number;
  total: number;
  currency: string;
  createdAt: Date;
  updatedAt: Date;
  status: OrderStatus;
  items: OrderItem[];
}
