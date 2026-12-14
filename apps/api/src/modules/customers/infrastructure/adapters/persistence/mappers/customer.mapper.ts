import type { Customer as PrismaCustomer } from '#prisma';
import { Customer } from '../../../../domain/entities/index.js';

export const mapPrismaCustomerToDomain = (
  customer: PrismaCustomer,
): Customer => ({
  id: customer.id,
  uid: customer.uid,
  firstName: customer.firstName,
  lastName: customer.lastName,
  email: customer.email,
  phone: customer.phone,
  identificationTypeId: customer.identificationTypeId,
  identificationNumber: customer.identificationNumber,
  createdAt: customer.createdAt,
  updatedAt: customer.updatedAt,
});
