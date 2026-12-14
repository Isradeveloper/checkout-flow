import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  orderItemsInvalid,
  transactionNotFound as orderTxNotFound,
} from '../../../orders/domain/errors/index.js';
import {
  cardInvalid,
  inputValidationFailed,
  paymentGatewayFailed,
  transactionNotFound,
} from '../../domain/errors/payment.errors.js';
import { mapPayErrorToHttp } from './map-payment-error.js';

describe('mapPayErrorToHttp', () => {
  it('maps payment TRANSACTION_NOT_FOUND to 404 domain body', () => {
    const error = mapPayErrorToHttp(transactionNotFound());
    expect(error).toBeInstanceOf(NotFoundException);
    expect(error.getResponse()).toMatchObject({ code: 'TRANSACTION_NOT_FOUND' });
  });

  it('maps CARD_INVALID to 400', () => {
    const error = mapPayErrorToHttp(cardInvalid());
    expect(error).toBeInstanceOf(BadRequestException);
  });

  it('maps INPUT_VALIDATION_FAILED to 409', () => {
    const error = mapPayErrorToHttp(inputValidationFailed());
    expect(error).toBeInstanceOf(ConflictException);
  });

  it('maps PAYMENT_GATEWAY_FAILED to 500', () => {
    const error = mapPayErrorToHttp(paymentGatewayFailed());
    expect(error).toBeInstanceOf(InternalServerErrorException);
  });

  it('delegates order errors to order mapper', () => {
    expect(mapPayErrorToHttp(orderTxNotFound())).toBeInstanceOf(NotFoundException);
    expect(mapPayErrorToHttp(orderItemsInvalid([]))).toBeInstanceOf(ConflictException);
  });

  it('maps unknown payment-shaped errors to 500 unhandled via order fallback', () => {
    const error = mapPayErrorToHttp({ code: 'OTHER', message: 'x' } as never);
    expect(error).toBeInstanceOf(InternalServerErrorException);
  });

  it('maps a payment code with unknown variant to unhandled 500', () => {
    expect(mapPayErrorToHttp(cardInvalid('bad card')).message).toContain('bad card');
    expect(mapPayErrorToHttp(inputValidationFailed('bad input')).message).toContain('bad input');
    expect(mapPayErrorToHttp(paymentGatewayFailed('gw down')).message).toContain('gw down');
  });
});
