import { BadRequestException, HttpStatus } from '@nestjs/common';
import { errAsync, okAsync } from 'neverthrow';
import { describe, expect, it, vi } from 'vitest';
import { orderPersistenceFailed } from '../domain/errors/index.js';
import { OrderController } from './order.controller.js';

const dto = {
  customer: {
    firstName: 'Ana',
    lastName: 'Perez',
    email: 'ana@mail.com',
    phone: '+573001234567',
    identificationTypeCode: 'CC',
    identificationNumber: '123',
  },
  items: [{ productUid: 'p1', quantity: 1, expectedUnitPrice: 100 }],
};

const pendingResult = (replayed: boolean) => ({
  order: {
    uid: 'o1',
    number: 'ORD-1',
    currency: 'COP',
    subtotal: 100,
    baseFee: 5,
    deliveryFee: 8,
    total: 113,
    status: { code: 'PENDING' },
    items: [],
  },
  payment: {},
  transaction: { uid: 'tx1' },
  replayed,
});

const makeRes = () => {
  const status = vi.fn().mockReturnThis();
  return { status, res: { status } as never };
};

describe('OrderController.createPending', () => {
  it('returns 201 on first creation', async () => {
    const useCase = { execute: vi.fn().mockReturnValue(okAsync(pendingResult(false))) };
    const controller = new OrderController(useCase as never, {} as never, {} as never);
    const { res, status } = makeRes();

    const result = await controller.createPending(dto as never, 'idem-1', res);

    expect(status).toHaveBeenCalledWith(HttpStatus.CREATED);
    expect(result.orderUid).toBe('o1');
    expect(useCase.execute).toHaveBeenCalledWith({
      idempotencyKey: 'idem-1',
      customer: dto.customer,
      items: dto.items.map((i) => ({ ...i, productName: undefined })),
    });
  });

  it('returns 200 on replay', async () => {
    const useCase = { execute: vi.fn().mockReturnValue(okAsync(pendingResult(true))) };
    const controller = new OrderController(useCase as never, {} as never, {} as never);
    const { res, status } = makeRes();

    await controller.createPending(dto as never, 'idem-1', res);

    expect(status).toHaveBeenCalledWith(HttpStatus.OK);
  });

  it('trims the idempotency key header', async () => {
    const useCase = { execute: vi.fn().mockReturnValue(okAsync(pendingResult(false))) };
    const controller = new OrderController(useCase as never, {} as never, {} as never);
    const { res } = makeRes();

    await controller.createPending(dto as never, '  idem-1  ', res);

    expect(useCase.execute).toHaveBeenCalledWith(
      expect.objectContaining({ idempotencyKey: 'idem-1' }),
    );
  });

  it.each([undefined, '', '   '])('rejects missing idempotency key (%o)', async (key) => {
    const useCase = { execute: vi.fn() };
    const controller = new OrderController(useCase as never, {} as never, {} as never);
    const { res } = makeRes();

    await expect(controller.createPending(dto as never, key, res)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(useCase.execute).not.toHaveBeenCalled();
  });

  it('maps domain errors through unwrapResult', async () => {
    const useCase = {
      execute: vi.fn().mockReturnValue(errAsync(orderPersistenceFailed())),
    };
    const controller = new OrderController(useCase as never, {} as never, {} as never);
    const { res } = makeRes();

    await expect(controller.createPending(dto as never, 'idem-1', res)).rejects.toThrow(
      'Failed to persist order',
    );
  });
});
