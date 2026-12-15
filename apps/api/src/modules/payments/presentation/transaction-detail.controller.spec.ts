import { errAsync, okAsync } from 'neverthrow';
import { describe, expect, it, vi } from 'vitest';
import { transactionNotFound as paymentTransactionNotFound } from '../domain/errors/index.js';
import { TransactionController } from './transaction.controller.js';

const now = new Date('2026-01-01');

const detail = {
  order: { uid: 'o1', number: 'ORD-1', status: { code: 'PAID' } },
  payment: { uid: 'pay-1', amount: 113, currency: 'COP' },
  transaction: {
    uid: 'tx1',
    status: { code: 'APPROVED' },
    paymentProvider: { code: 'FAKE' },
    providerRef: 'ref-1',
    installments: 1,
    cardLast4: '4242',
    cardExpMonth: 12,
    cardExpYear: 2030,
    createdAt: now,
    updatedAt: now,
  },
};

describe('TransactionController.findByUid', () => {
  it('delegates and maps detail', async () => {
    const payUc = { execute: vi.fn() };
    const findUc = { execute: vi.fn().mockReturnValue(okAsync(detail)) };
    const controller = new TransactionController(payUc as never, findUc as never);

    const result = await controller.findByUid('tx1');

    expect(findUc.execute).toHaveBeenCalledWith('tx1');
    expect(result.transactionUid).toBe('tx1');
    expect(result.status).toBe('APPROVED');
    expect(result.orderUid).toBe('o1');
  });

  it('maps TRANSACTION_NOT_FOUND to 404', async () => {
    const payUc = { execute: vi.fn() };
    const findUc = {
      execute: vi.fn().mockReturnValue(errAsync(paymentTransactionNotFound())),
    };
    const controller = new TransactionController(payUc as never, findUc as never);

    await expect(controller.findByUid('missing')).rejects.toThrow('Transaction not found');
  });
});
