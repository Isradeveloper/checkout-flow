import { describe, expect, it } from 'vitest';
import { toTransactionDetailResponse } from './transaction-detail-response.mapper.js';

const now = new Date('2026-01-01');

const detail = {
  order: {
    uid: 'o1',
    number: 'ORD-1',
    status: { code: 'PAID' },
  },
  payment: { uid: 'pay-1', amount: 113_000, currency: 'COP' },
  transaction: {
    uid: 'tx-1',
    status: { code: 'APPROVED' },
    paymentProvider: { code: 'EXTERNAL_GATEWAY' },
    providerRef: 'ref-1',
    installments: 1,
    cardLast4: '4242',
    cardExpMonth: 12,
    cardExpYear: 2030,
    createdAt: now,
    updatedAt: now,
  },
};

describe('toTransactionDetailResponse', () => {
  it('maps transaction + payment + order fields', () => {
    const result = toTransactionDetailResponse(detail as never);

    expect(result).toEqual({
      transactionUid: 'tx-1',
      status: 'APPROVED',
      provider: 'EXTERNAL_GATEWAY',
      providerRef: 'ref-1',
      installments: 1,
      cardLast4: '4242',
      cardExpMonth: 12,
      cardExpYear: 2030,
      orderUid: 'o1',
      orderNumber: 'ORD-1',
      orderStatus: 'PAID',
      paymentUid: 'pay-1',
      amount: 113_000,
      currency: 'COP',
      createdAt: now,
      updatedAt: now,
    });
  });
});
