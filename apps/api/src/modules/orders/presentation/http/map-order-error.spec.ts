import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  OrderErrorCode,
  invalidOrderPagination,
  idempotencyKeyReused,
  orderItemsInvalid,
  orderNotFound,
  orderPersistenceFailed,
  orderStatusNotFound,
  paymentProviderNotFound,
  transactionNotFound,
  transactionNotPayable,
  transactionStatusNotFound,
  transactionTypeNotFound,
} from '../../domain/errors/order.errors.js';
import { mapOrderErrorToHttp } from './map-order-error.js';

describe('mapOrderErrorToHttp', () => {
  it('ITEMS_INVALID -> 409 with issues body', () => {
    const error = mapOrderErrorToHttp(orderItemsInvalid([]));
    expect(error).toBeInstanceOf(ConflictException);
    expect(error.getResponse()).toMatchObject({ code: OrderErrorCode.ITEMS_INVALID, issues: [] });
  });

  it('IDEMPOTENCY_KEY_REUSED -> 409 without issues', () => {
    const error = mapOrderErrorToHttp(idempotencyKeyReused());
    expect(error).toBeInstanceOf(ConflictException);
    expect(error.getResponse()).toEqual({
      message: 'Idempotency-Key was already used with a different request',
      code: OrderErrorCode.IDEMPOTENCY_KEY_REUSED,
    });
  });

  it('TRANSACTION_NOT_FOUND -> 404', () => {
    expect(mapOrderErrorToHttp(transactionNotFound())).toBeInstanceOf(NotFoundException);
  });

  it('ORDER_NOT_FOUND -> 404', () => {
    const error = mapOrderErrorToHttp(orderNotFound());
    expect(error).toBeInstanceOf(NotFoundException);
    expect(error.getResponse()).toMatchObject({ code: OrderErrorCode.ORDER_NOT_FOUND });
  });

  it('INVALID_PAGINATION -> 400', () => {
    const error = mapOrderErrorToHttp(invalidOrderPagination());
    expect(error).toBeInstanceOf(BadRequestException);
  });

  it('TRANSACTION_NOT_PAYABLE -> 409', () => {
    expect(mapOrderErrorToHttp(transactionNotPayable())).toBeInstanceOf(ConflictException);
  });

  it.each([
    orderPersistenceFailed(),
    orderStatusNotFound(),
    transactionStatusNotFound(),
    transactionTypeNotFound(),
    paymentProviderNotFound(),
  ])('catalog/persistence errors -> 500 (%o)', (domainError) => {
    const error = mapOrderErrorToHttp(domainError);
    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect(error.message).toBe(domainError.message);
  });

  it('unknown error -> 500 unhandled', () => {
    const error = mapOrderErrorToHttp({ code: 'OTHER', message: 'x' } as never);
    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect(error.message).toContain('Unhandled order error');
  });
});
