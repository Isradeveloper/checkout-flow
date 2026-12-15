import {
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { orderPersistenceFailed } from '../../../orders/domain/errors/index.js';
import { transactionNotFound } from '../../domain/errors/index.js';
import { mapFindTransactionDetailErrorToHttp } from './map-find-transaction-detail-error.js';

describe('mapFindTransactionDetailErrorToHttp', () => {
  it('maps payment TRANSACTION_NOT_FOUND to 404', () => {
    const error = mapFindTransactionDetailErrorToHttp(transactionNotFound());
    expect(error).toBeInstanceOf(NotFoundException);
    expect(error.getResponse()).toMatchObject({ code: 'TRANSACTION_NOT_FOUND' });
  });

  it('delegates order errors to order mapper (500 for persistence)', () => {
    const error = mapFindTransactionDetailErrorToHttp(orderPersistenceFailed());
    expect(error).toBeInstanceOf(InternalServerErrorException);
  });

  it('maps unknown payment codes to 500 unhandled', () => {
    const error = mapFindTransactionDetailErrorToHttp({
      code: 'OTHER',
      message: 'x',
    } as never);
    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect(error.message).toContain('Unhandled');
  });

  it('maps INPUT_VALIDATION_FAILED to 409', () => {
    const error = mapFindTransactionDetailErrorToHttp({
      code: 'INPUT_VALIDATION_FAILED',
      message: 'bad input',
    });
    expect(error).toBeInstanceOf(ConflictException);
  });
});
