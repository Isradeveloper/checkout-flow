import { describe, expect, it } from 'vitest';
import {
  idempotencyKeyReused,
  insufficientStockIssue,
  orderItemsInvalid,
  orderPersistenceFailed,
  orderStatusNotFound,
  paymentProviderNotFound,
  priceMismatchIssue,
  productNotFoundIssue,
  transactionNotFound,
  transactionNotPayable,
  transactionStatusNotFound,
  transactionTypeNotFound,
} from './order.errors.js';

describe('order error factories', () => {
  it('builds all singleton factories', () => {
    expect(orderPersistenceFailed()).toMatchObject({ code: 'ORDER_PERSISTENCE_FAILED' });
    expect(orderStatusNotFound()).toMatchObject({ code: 'ORDER_STATUS_NOT_FOUND' });
    expect(transactionStatusNotFound()).toMatchObject({ code: 'TRANSACTION_STATUS_NOT_FOUND' });
    expect(transactionTypeNotFound()).toMatchObject({ code: 'TRANSACTION_TYPE_NOT_FOUND' });
    expect(paymentProviderNotFound()).toMatchObject({ code: 'PAYMENT_PROVIDER_NOT_FOUND' });
    expect(transactionNotFound()).toMatchObject({ code: 'TRANSACTION_NOT_FOUND' });
    expect(transactionNotPayable()).toMatchObject({ code: 'TRANSACTION_NOT_PAYABLE' });
    expect(idempotencyKeyReused()).toMatchObject({ code: 'ORDER_IDEMPOTENCY_KEY_REUSED' });
  });

  it('builds items invalid with issues', () => {
    const issue = productNotFoundIssue({ productUid: 'u1' });
    expect(orderItemsInvalid([issue])).toEqual({
      code: 'ORDER_ITEMS_INVALID',
      message: 'Cart is out of date',
      issues: [issue],
    });
  });
});

describe('order item issue factories', () => {
  it('productNotFoundIssue falls back to uid label', () => {
    expect(productNotFoundIssue({ productUid: 'u1' })).toEqual({
      code: 'PRODUCT_NOT_FOUND',
      productUid: 'u1',
      productName: null,
      message: 'Product u1 is no longer available',
    });
    expect(productNotFoundIssue({ productUid: 'u1', productName: '  ' }).message).toBe(
      'Product u1 is no longer available',
    );
  });

  it('productNotFoundIssue uses trimmed name', () => {
    expect(productNotFoundIssue({ productUid: 'u1', productName: ' Tote ' })).toMatchObject({
      productName: 'Tote',
      message: 'Product Tote is no longer available',
    });
  });

  it('priceMismatchIssue carries both prices', () => {
    expect(
      priceMismatchIssue({
        productUid: 'u1',
        productName: 'Tote',
        expectedUnitPrice: 10,
        currentUnitPrice: 12,
      }),
    ).toMatchObject({ code: 'PRICE_MISMATCH', expectedUnitPrice: 10, currentUnitPrice: 12 });
  });

  it('insufficientStockIssue differentiates zero vs partial stock', () => {
    expect(
      insufficientStockIssue({
        productUid: 'u1',
        productName: 'Tote',
        requestedQuantity: 3,
        availableStock: 0,
      }).message,
    ).toBe('Tote is out of stock');

    expect(
      insufficientStockIssue({
        productUid: 'u1',
        productName: 'Tote',
        requestedQuantity: 5,
        availableStock: 2,
      }),
    ).toMatchObject({ code: 'INSUFFICIENT_STOCK', requestedQuantity: 5, availableStock: 2 });
  });
});
