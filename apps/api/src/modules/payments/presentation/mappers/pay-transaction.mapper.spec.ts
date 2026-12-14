import { describe, expect, it } from 'vitest';
import {
  toPayTransactionCommand,
  toPayTransactionResponse,
} from './pay-transaction.mapper.js';

describe('toPayTransactionCommand', () => {
  it('maps dto trimming identificationNumber and nulling optionals', () => {
    expect(
      toPayTransactionCommand('tx-uid', {
        cardToken: 'tok_x',
        installments: 3,
        acceptanceToken: 'a',
        acceptPersonalAuth: 'b',
        delivery: {
          firstName: 'Ana',
          lastName: 'Perez',
          email: 'ana@mail.com',
          phone: '+57 3001234567',
          identificationTypeCode: 'CC',
          identificationNumber: ' 123 ',
          address: 'Calle 1',
          city: 'Bogota',
          state: undefined,
          zip: undefined,
          country: undefined,
        },
      } as never),
    ).toEqual({
      transactionUid: 'tx-uid',
      cardToken: 'tok_x',
      installments: 3,
      acceptanceToken: 'a',
      acceptPersonalAuth: 'b',
      delivery: {
        firstName: 'Ana',
        lastName: 'Perez',
        email: 'ana@mail.com',
        phone: '+57 3001234567',
        identificationTypeCode: 'CC',
        identificationNumber: '123',
        address: 'Calle 1',
        city: 'Bogota',
        state: null,
        zip: null,
        country: null,
      },
    });
  });
});

describe('toPayTransactionResponse', () => {
  it('projects order/transaction fields', () => {
    expect(
      toPayTransactionResponse({
        order: {
          uid: 'o1',
          number: 'ORD-1',
          currency: 'COP',
          total: 113_000,
          status: { code: 'PAID' },
        },
        transaction: {
          uid: 'tx1',
          providerRef: 'ref-1',
          status: { code: 'APPROVED' },
        },
        replayed: false,
      } as never),
    ).toEqual({
      orderUid: 'o1',
      orderNumber: 'ORD-1',
      orderStatus: 'PAID',
      transactionUid: 'tx1',
      transactionStatus: 'APPROVED',
      providerRef: 'ref-1',
      currency: 'COP',
      amount: 113_000,
      replayed: false,
    });
  });
});
