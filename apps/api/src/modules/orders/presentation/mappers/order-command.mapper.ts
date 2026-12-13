import type { CreatePendingOrderCommand } from '../../application/commands/index.js';
import type { CreatePendingOrderDto } from '../dtos/index.js';

export const toCreatePendingOrderCommand = (
  dto: CreatePendingOrderDto,
  idempotencyKey: string,
): CreatePendingOrderCommand => ({
  idempotencyKey,
  customer: {
    firstName: dto.customer.firstName,
    lastName: dto.customer.lastName,
    email: dto.customer.email,
    phone: dto.customer.phone,
  },
  items: dto.items.map((item) => ({
    productUid: item.productUid,
    productName: item.productName,
    quantity: item.quantity,
    expectedUnitPrice: item.expectedUnitPrice,
  })),
});
