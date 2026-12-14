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
}