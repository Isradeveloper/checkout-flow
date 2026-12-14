import { ORDER_BASE_FEE, ORDER_DELIVERY_FEE } from '@checkout-flow/catalog';
import { describe, expect, it } from 'vitest';
import { buildPersistPendingOrderCommand } from './build-persist-pending-order-command.js';
import { collectOrderItemIssues } from './collect-order-item-issues.js';
import { indexProductsByUid, validateOrderItems } from './validate-order-items.js';
import type { Product } from '../../../products/domain/entities/index.js';

const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  id: 1,
  uid: 'p1',
  sku: 'SKU-1',
  name: 'Tote',
  description: 'd',
  price: 50_000,
  stock: 5,
  reservedStock: 1,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  deletedAt: null,
  images: [],
  ...overrides,
});

describe('indexProductsByUid', () => {
  it('indexes by uid', () => {
    const p = makeProduct();
    expect(indexProductsByUid([p]).get('p1')).toBe(p);
  });
});

describe('validateOrderItems', () => {
  it('returns ok map when valid', () => {
    const result = validateOrderItems(
      [{ productUid: 'p1', quantity: 1, expectedUnitPrice: 50_000 }],
      [makeProduct()],
    );
    expect(result.isOk()).toBe(true);
  });

  it('returns err with issues when invalid', () => {
    const result = validateOrderItems(
      [{ productUid: 'missing', quantity: 1, expectedUnitPrice: 1 }],
      [makeProduct()],
    );
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('ORDER_ITEMS_INVALID');
  });
});

describe('collectOrderItemIssues', () => {
  it('collects not-found, price mismatch and out-of-stock', () => {
    const products = new Map([['p1', makeProduct()]]);
    const issues = collectOrderItemIssues(
      [
        { productUid: 'missing', quantity: 1, expectedUnitPrice: 1 },
        { productUid: 'p1', quantity: 99, expectedUnitPrice: 1 },
      ],
      products,
    );
    expect(issues.map((i) => i.code)).toContain('PRODUCT_NOT_FOUND');
    expect(issues.map((i) => i.code)).toContain('PRICE_MISMATCH');
    expect(issues.map((i) => i.code)).toContain('INSUFFICIENT_STOCK');
  });

  it('returns empty when all items valid', () => {
    const products = new Map([['p1', makeProduct()]]);
    expect(
      collectOrderItemIssues(
        [{ productUid: 'p1', quantity: 2, expectedUnitPrice: 50_000 }],
        products,
      ),
    ).toEqual([]);
  });
});

describe('buildPersistPendingOrderCommand', () => {
  it('computes totals with catalog fees and normalizes customer', () => {
    const product = makeProduct();
    const command = buildPersistPendingOrderCommand({
      command: {
        idempotencyKey: 'idem-1',
        customer: {
          firstName: 'Ana',
          lastName: 'Perez',
          email: '  ANA@Mail.com ',
          phone: '+57 3001234567',
          identificationTypeCode: 'CC',
          identificationNumber: ' 123 ',
        },
        items: [{ productUid: 'p1', quantity: 2, expectedUnitPrice: 50_000 }],
      },
      productsByUid: new Map([['p1', product]]),
    });

    expect(command.customer.email).toBe('ana@mail.com');
    expect(command.customer.identificationNumber).toBe('123');
    expect(command.subtotal).toBe(100_000);
    expect(command.baseFee).toBe(ORDER_BASE_FEE);
    expect(command.deliveryFee).toBe(ORDER_DELIVERY_FEE);
    expect(command.total).toBe(100_000 + ORDER_BASE_FEE + ORDER_DELIVERY_FEE);
    expect(command.currency).toBe('COP');
    expect(command.items[0]).toMatchObject({ productId: 1, unitPrice: 50_000, subtotal: 100_000 });
    expect(command.requestHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('accepts custom currency', () => {
    const product = makeProduct();
    const command = buildPersistPendingOrderCommand({
      command: {
        idempotencyKey: 'k',
        customer: {
          firstName: 'A',
          lastName: 'B',
          email: 'a@b.co',
          phone: '+57 1',
          identificationTypeCode: 'CC',
          identificationNumber: '1',
        },
        items: [{ productUid: 'p1', quantity: 1, expectedUnitPrice: 50_000 }],
      },
      productsByUid: new Map([['p1', product]]),
      currency: 'USD',
    });
    expect(command.currency).toBe('USD');
  });
});
