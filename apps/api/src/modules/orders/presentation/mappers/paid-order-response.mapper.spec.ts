import { describe, expect, it } from 'vitest';
import {
  toListPaidOrdersCommand,
  toListPaidOrdersResponse,
  toPaidOrderResponse,
} from './paid-order-response.mapper.js';

const now = new Date('2026-01-01');

const order = {
  uid: 'o1',
  number: 'ORD-1',
  status: { code: 'PAID' },
  currency: 'COP',
  customerId: 10,
  subtotal: 100_000,
  baseFee: 5_000,
  deliveryFee: 8_000,
  total: 113_000,
  createdAt: now,
  updatedAt: now,
  items: [
    {
      id: 1,
      uid: 'item-1',
      productUid: 'prod-1',
      productName: 'Tote',
      productSku: 'SKU-1',
      quantity: 2,
      unitPrice: 50_000,
      subtotal: 100_000,
    },
  ],
};

describe('paid order mappers', () => {
  it('toListPaidOrdersCommand passes pagination through', () => {
    expect(toListPaidOrdersCommand({ page: 2, pageSize: 5 })).toEqual({
      page: 2,
      pageSize: 5,
    });
    expect(toListPaidOrdersCommand({})).toEqual({
      page: undefined,
      pageSize: undefined,
    });
  });

  it('toPaidOrderResponse maps order + items', () => {
    const result = toPaidOrderResponse(order as never);
    expect(result).toMatchObject({
      orderUid: 'o1',
      orderNumber: 'ORD-1',
      status: 'PAID',
      customerId: 10,
      total: 113_000,
    });
    expect(result.items[0]?.productName).toBe('Tote');
    expect(result).not.toHaveProperty('payment');
  });

  it('toListPaidOrdersResponse wraps items + pagination', () => {
    const result = toListPaidOrdersResponse({
      items: [order],
      pagination: { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 },
    } as never);
    expect(result.items).toHaveLength(1);
    expect(result.pagination.totalItems).toBe(1);
  });
});
