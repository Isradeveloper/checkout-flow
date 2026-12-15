import { errAsync, okAsync } from 'neverthrow';
import { describe, expect, it, vi } from 'vitest';
import {
  invalidOrderPagination,
  orderNotFound,
} from '../domain/errors/index.js';
import { OrderController } from './order.controller.js';

const now = new Date('2026-01-01');

const customer = {
  id: 10,
  uid: 'cust-1',
  firstName: 'Ana',
  lastName: 'Perez',
  email: 'ana@mail.com',
  phone: '+573001234567',
  identificationTypeId: 1,
  identificationTypeCode: 'CC',
  identificationTypeName: 'Citizenship card',
  identificationNumber: '123',
  createdAt: now,
  updatedAt: now,
};

const detail = {
  customer,
  order: {
    uid: 'o1',
    number: 'ORD-1',
    status: { code: 'PAID' },
    currency: 'COP',
    subtotal: 100,
    baseFee: 5,
    deliveryFee: 8,
    discount: 0,
    tax: 0,
    total: 113,
    createdAt: now,
    updatedAt: now,
    items: [],
  },
  payment: null,
  delivery: null,
};

const paidResult = {
  items: [
    {
      ...detail.order,
      customerId: 10,
    },
  ],
  pagination: { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 },
};

const makeController = () => {
  const createUc = { execute: vi.fn() };
  const findDetailUc = { execute: vi.fn() };
  const findPaidUc = { execute: vi.fn() };
  const controller = new OrderController(
    createUc as never,
    findDetailUc as never,
    findPaidUc as never,
  );
  return { controller, findDetailUc, findPaidUc };
};

describe('OrderController reads', () => {
  it('findByUid delegates and maps response with full customer', async () => {
    const { controller, findDetailUc } = makeController();
    findDetailUc.execute.mockReturnValue(okAsync(detail));

    const result = await controller.findByUid('o1');

    expect(findDetailUc.execute).toHaveBeenCalledWith('o1');
    expect(result.orderUid).toBe('o1');
    expect(result.status).toBe('PAID');
    expect(result.customer.uid).toBe('cust-1');
    expect(result.customer.identificationTypeCode).toBe('CC');
    expect(result.payment).toBeNull();
    expect(result.delivery).toBeNull();
  });

  it('findByUid maps ORDER_NOT_FOUND', async () => {
    const { controller, findDetailUc } = makeController();
    findDetailUc.execute.mockReturnValue(errAsync(orderNotFound()));

    await expect(controller.findByUid('missing')).rejects.toThrow('Order not found');
  });

  it('findPaid delegates with pagination and maps response', async () => {
    const { controller, findPaidUc } = makeController();
    findPaidUc.execute.mockReturnValue(okAsync(paidResult));

    const result = await controller.findPaid({ page: 1, pageSize: 10 } as never);

    expect(findPaidUc.execute).toHaveBeenCalledWith({ page: 1, pageSize: 10 });
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.status).toBe('PAID');
    expect(result.pagination.totalItems).toBe(1);
  });

  it('findPaid maps INVALID_PAGINATION', async () => {
    const { controller, findPaidUc } = makeController();
    findPaidUc.execute.mockReturnValue(errAsync(invalidOrderPagination()));

    await expect(
      controller.findPaid({ page: 0, pageSize: 999 } as never),
    ).rejects.toThrow('Invalid pagination parameters');
  });
});
