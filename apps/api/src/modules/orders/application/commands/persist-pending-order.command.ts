export type PersistPendingOrderCustomer = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  identificationTypeCode: string;
  identificationNumber: string;
};

export type PersistPendingOrderItem = {
  productId: number;
  productUid: string;
  productName: string;
  productSku: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

export type PersistPendingOrderCommand = {
  idempotencyKey: string;
  requestHash: string;
  customer: PersistPendingOrderCustomer;
  subtotal: number;
  baseFee: number;
  deliveryFee: number;
  total: number;
  currency: string;
  items: PersistPendingOrderItem[];
};
