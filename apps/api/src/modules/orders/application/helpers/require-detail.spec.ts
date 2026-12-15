import { errAsync, okAsync } from 'neverthrow';
import { describe, expect, it } from 'vitest';
import {
  orderNotFound,
  orderPersistenceFailed,
  transactionNotFound,
} from '../../domain/errors/index.js';
import {
  requireOrderDetail,
  requireTransactionDetail,
} from './require-detail.js';

describe('require detail helpers', () => {
  it('requireOrderDetail returns value when present', async () => {
    const result = await requireOrderDetail(okAsync({ uid: 'o1' }));
    expect(result.isOk()).toBe(true);
  });

  it('requireOrderDetail returns ORDER_NOT_FOUND on null', async () => {
    const result = await requireOrderDetail(okAsync(null));
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error).toEqual(orderNotFound());
  });

  it('requireTransactionDetail returns TRANSACTION_NOT_FOUND on null', async () => {
    const result = await requireTransactionDetail(okAsync(null));
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error).toEqual(transactionNotFound());
  });

  it('propagates persistence errors unchanged', async () => {
    const result = await requireOrderDetail(errAsync(orderPersistenceFailed()));
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error).toEqual(orderPersistenceFailed());
  });
});
