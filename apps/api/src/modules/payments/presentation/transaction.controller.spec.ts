import { okAsync } from 'neverthrow';
import { describe, expect, it, vi } from 'vitest';
import { TransactionController } from './transaction.controller.js';

const paid = {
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
};

const dto = {
  cardToken: 'tok_stub_approved',
  installments: 1,
  acceptanceToken: 'a',
  acceptPersonalAuth: 'b',
  delivery: {
    firstName: 'Ana',
    lastName: 'Perez',
    email: 'ana@mail.com',
    phone: '+573001234567',
    identificationTypeCode: 'CC',
    identificationNumber: ' 123 ',
    address: 'Calle 1',
    city: 'Bogota',
    state: 'Cundinamarca',
    zip: '110111',
    country: 'CO',
  },
};

describe('TransactionController.pay', () => {
  it('delegates to use case with mapped command and returns response', async () => {
    const useCase = { execute: vi.fn().mockReturnValue(okAsync(paid)) };
    const controller = new TransactionController(useCase as never, {} as never);

    const result = await controller.pay('tx-uid', dto as never);

    expect(useCase.execute).toHaveBeenCalledWith({
      transactionUid: 'tx-uid',
      cardToken: 'tok_stub_approved',
      installments: 1,
      acceptanceToken: 'a',
      acceptPersonalAuth: 'b',
      cardLast4: null,
      cardExpMonth: null,
      cardExpYear: null,
      delivery: expect.objectContaining({ identificationNumber: '123' }),
    });
    expect(result).toEqual({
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
