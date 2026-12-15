import { errAsync, okAsync } from 'neverthrow';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  orderNotFound,
  orderPersistenceFailed,
} from '../../domain/errors/index.js';
import { OrderRepositoryPort } from '../ports/persistence/order.repository.port.js';
import { FindOrderDetailByUidUseCase } from './find-order-detail-by-uid.use-case.js';

class FakeOrderRepository extends OrderRepositoryPort {
  releaseExpiredReservations = vi.fn();
  createPending = vi.fn();
  findTransactionForPayment = vi.fn();
  claimPaymentAttempt = vi.fn();
  releasePaymentAttempt = vi.fn();
  saveProviderRefWhileProcessing = vi.fn();
  finalizePayment = vi.fn();
  findDetailByUid = vi.fn();
  findTransactionDetailByUid = vi.fn();
  findPaid = vi.fn();
}

const detail = {
  order: { uid: '11111111-1111-4111-8111-111111111111', number: 'ORD-1' },
  customer: {
    id: 10,
    uid: 'cust-1',
    firstName: 'Ana',
    lastName: 'Perez',
    email: 'ana@mail.com',
    phone: '+573001234567',
    identificationTypeId: 1,
    identificationTypeCode: 'CC',
    identificationTypeName: 'Citizenship card',
    identificationNumber: '123',
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
  },
  payment: { uid: 'pay-1', transactions: [{ uid: 'tx-1' }] },
  delivery: { uid: 'del-1' },
};

describe('FindOrderDetailByUidUseCase', () => {
  let repository: FakeOrderRepository;
  let useCase: FindOrderDetailByUidUseCase;

  beforeEach(() => {
    repository = new FakeOrderRepository();
    useCase = new FindOrderDetailByUidUseCase(repository);
  });

  it('returns the detail when found', async () => {
    repository.findDetailByUid.mockReturnValue(okAsync(detail));

    const result = await useCase.execute(detail.order.uid);

    expect(result.isOk()).toBe(true);
    expect(repository.findDetailByUid).toHaveBeenCalledWith(detail.order.uid);
    if (result.isOk()) expect(result.value.order.uid).toBe(detail.order.uid);
  });

  it('returns ORDER_NOT_FOUND when repository returns null', async () => {
    repository.findDetailByUid.mockReturnValue(okAsync(null));

    const result = await useCase.execute('missing-uid');

    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error).toEqual(orderNotFound());
  });

  it('propagates persistence errors', async () => {
    repository.findDetailByUid.mockReturnValue(errAsync(orderPersistenceFailed()));

    const result = await useCase.execute('o1');

    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error).toEqual(orderPersistenceFailed());
  });
});
