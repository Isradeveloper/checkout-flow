export type CreatePendingOrderCustomer = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  identificationTypeCode: string;
  identificationNumber: string;
};

export type CreatePendingOrderItem = {
  productUid: string;
  productName?: string;
  quantity: number;
  expectedUnitPrice: number;
};

export type CreatePendingOrderCommand = {
  idempotencyKey: string;
  customer: CreatePendingOrderCustomer;
  items: CreatePendingOrderItem[];
};
