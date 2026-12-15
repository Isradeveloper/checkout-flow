import type { OrderCustomer } from '../../domain/entities/order-customer.entity.js';

export const toOrderCustomerResponse = (customer: OrderCustomer) => ({
  id: customer.id,
  uid: customer.uid,
  firstName: customer.firstName,
  lastName: customer.lastName,
  email: customer.email,
  phone: customer.phone,
  identificationTypeCode: customer.identificationTypeCode,
  identificationTypeName: customer.identificationTypeName,
  identificationNumber: customer.identificationNumber,
  createdAt: customer.createdAt,
  updatedAt: customer.updatedAt,
});
