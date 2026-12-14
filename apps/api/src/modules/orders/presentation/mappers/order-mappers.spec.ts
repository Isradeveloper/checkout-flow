import { describe, expect, it } from 'vitest';
import { toCreatePendingOrderCommand } from './order-command.mapper.js';
import { toCreatePendingOrderResponse } from './order-response.mapper.js';

describe('toCreatePendingOrderCommand', () => {
  it('maps dto trimming identificationNumber', () => {
    expect(
      toCreatePendingOrderCommand(
        {
          customer: {
            firstName: 'Ana',
            lastName: 'Perez',
            email: 'ana@mail.com',
            phone: '+57 3001234567',
            identificationTypeCode: 'CC',
            identificationNumber: ' 123 ',
          },
          items: [
            { productUid: 'p1', productName: 'Tote', quantity: 2, expectedUnitPrice: 100 },
          ],
        } as never,
        'idem-1',
      ),
    ).toEqual({
      idempotencyKey: 'idem-1',
      customer: {
        firstName: 'Ana',
        lastName: 'Perez',
        email: 'ana@mail.com',
        phone: '+57 3001234567',
        identificationTypeCode: 'CC',
        identificationNumber: '123',
      },
      items: [
        { productUid: 'p1', productName: 'Tote', quantity: 2, expectedUnitPrice: 100 },
      ],
    });
  });
});

describe('toCreatePendingOrderResponse', () => {
  it('projects order + transaction fields', () => {
    const now = new Date('2026-01-01');
    const result = {
      order: {
        uid: 'o1',
        number: 'ORD-1',
        currency: 'COP',
        subtotal: 100,
        baseFee: 5,
        deliveryFee: 8,
        total: 113,
        status: { code: 'PENDING' },
        items: [
          { productUid: 'p1', productName: 'Tote', quantity: 1, unitPrice: 100, subtotal: 100 },
        ],
      },
      transaction: { uid: 'tx1' },
      replayed: false,
    } as never;

    expect(toCreatePendingOrderResponse(result)).toEqual({
      orderUid: 'o1',
      orderNumber: 'ORD-1',
      transactionUid: 'tx1',
      status: 'PENDING',
      currency: 'COP',
      items: [
        { productUid: 'p1', productName: 'Tote', quantity: 1, unitPrice: 100, subtotal: 100 },
      ],
      subtotal: 100,
      baseFee: 5,
      deliveryFee: 8,
      total: 113,
    });
    expect(now).toBeInstanceOf(Date);
  });
});
