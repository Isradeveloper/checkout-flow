import {
  OrderStatusCode,
  PaymentProviderCode,
  TransactionStatusCode,
} from '@checkout-flow/catalog';
import { describe, expect, it } from 'vitest';
import { mapChargeToFinalize } from './map-charge-to-finalize.js';
import { parsePayToken } from './parse-pay-token.js';

const delivery = {
  firstName: 'Ana',
  lastName: 'Perez',
  email: 'ana@mail.com',
  phone: '+573001234567',
  identificationTypeCode: 'CC',
  identificationNumber: '123',
  address: 'Calle 1',
  city: 'Bogota',
  state: null,
  zip: null,
  country: 'CO',
};

const card = { installments: 1, cardLast4: null, cardExpMonth: null, cardExpYear: null };

describe('mapChargeToFinalize', () => {
  const base = {
    transactionId: 20,
    orderId: 1,
    paymentProviderCode: PaymentProviderCode.FAKE,
    delivery,
    card,
  };

  it('propagates masked card metadata from the charge', () => {
    const result = mapChargeToFinalize({
      ...base,
      charge: {
        status: TransactionStatusCode.APPROVED,
        providerRef: 'r1',
        message: 'ok',
        cardLast4: '1234',
        cardExpMonth: 9,
        cardExpYear: 2031,
      },
    });
    expect(result.card).toEqual({
      installments: 1,
      cardLast4: '1234',
      cardExpMonth: 9,
      cardExpYear: 2031,
    });
  });

  it('falls back to nulls when the charge has no card metadata', () => {
    const result = mapChargeToFinalize({
      ...base,
      charge: { status: TransactionStatusCode.APPROVED, providerRef: 'r1', message: 'ok' },
    });
    expect(result.card).toEqual(card);
  });

  it('APPROVED -> PAID with delivery', () => {
    const result = mapChargeToFinalize({
      ...base,
      charge: { status: TransactionStatusCode.APPROVED, providerRef: 'r1', message: 'ok' },
    });
    expect(result).toMatchObject({
      transactionStatusCode: TransactionStatusCode.APPROVED,
      orderStatusCode: OrderStatusCode.PAID,
      delivery,
      providerRef: 'r1',
    });
  });

  it('DECLINED -> FAILED without delivery', () => {
    const result = mapChargeToFinalize({
      ...base,
      charge: { status: TransactionStatusCode.DECLINED, providerRef: 'r2', message: 'no' },
    });
    expect(result.transactionStatusCode).toBe(TransactionStatusCode.DECLINED);
    expect(result.orderStatusCode).toBe(OrderStatusCode.FAILED);
    expect('delivery' in result).toBe(false);
  });

  it('ERROR -> ERROR/FAILED without delivery', () => {
    const result = mapChargeToFinalize({
      ...base,
      charge: { status: TransactionStatusCode.ERROR, providerRef: 'r3', message: 'err' },
    });
    expect(result.transactionStatusCode).toBe(TransactionStatusCode.ERROR);
    expect(result.orderStatusCode).toBe(OrderStatusCode.FAILED);
  });
});

describe('parsePayToken', () => {
  const validCommand = {
    transactionUid: 'tx-uid',
    cardToken: 'tok_stub_approved',
    installments: 1,
    acceptanceToken: '  acceptance-token  ',
    acceptPersonalAuth: '  personal-auth  ',
    delivery,
  };

  it('parses valid token trimming acceptance tokens', () => {
    const result = parsePayToken(validCommand as never);
    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.charge).toEqual({
        cardToken: 'tok_stub_approved',
        installments: 1,
        acceptanceToken: 'acceptance-token',
        acceptPersonalAuth: 'personal-auth',
        customerEmail: 'ana@mail.com',
      });
      expect(result.value.card).toEqual(card);
    }
  });

  it.each([
    [{ cardToken: 'bad-token' }, 'Card token is invalid'],
    [{ installments: 5 }, 'Card installments are invalid'],
    [{ acceptanceToken: '   ' }, 'Acceptance token is required'],
    [{ acceptPersonalAuth: '' }, 'Personal data authorization token is required'],
  ])('rejects %o', (patch, message) => {
    const result = parsePayToken({ ...validCommand, ...patch } as never);
    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.code).toBe('CARD_INVALID');
      expect(result.error.message).toBe(message);
    }
  });
});
