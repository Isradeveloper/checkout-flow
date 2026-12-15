import { errAsync, okAsync } from 'neverthrow';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  invalidOrderPagination,
  orderPersistenceFailed,
} from '../../domain/errors/index.js';
import { OrderRepositoryPort } from '../ports/persistence/order.repository.port.js';
import { FindPaidOrdersUseCase } from './find-paid-orders.use-case.js';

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

const paidPage = {
  items: [{ uid: 'o1', status: { code: 'PAID' } }],
  pagination: { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 },
};

describe('FindPaidOrdersUseCase', () => {
  let repository: FakeOrderRepository;
  let useCase: FindPaidOrdersUseCase;

  beforeEach(() => {
    repository = new FakeOrderRepository();
    useCase = new FindPaidOrdersUseCase(repository);
  });

  it('delegates to repository with the command', async () => {
    repository.findPaid.mockReturnValue(okAsync(paidPage));

    const result = await useCase.execute({ page: 1, pageSize: 10 });

    expect(repository.findPaid).toHaveBeenCalledWith({ page: 1, pageSize: 10 });
    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value.items).toHaveLength(1);
  });

  it('accepts empty command (defaults applied in adapter)', async () => {
    repository.findPaid.mockReturnValue(okAsync(paidPage));

    const result = await useCase.execute({});

    expect(result.isOk()).toBe(true);
  });

  it.each([
    { page: 0 },
    { page: -1 },
    { page: 1.5 },
    { pageSize: 0 },
    { pageSize: -5 },
    { pageSize: 51 },
    { pageSize: 2.5 },
  ])('rejects invalid pagination (%o)', async (command) => {
    const result = await useCase.execute(command);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error).toEqual(invalidOrderPagination());
    expect(repository.findPaid).not.toHaveBeenCalled();
  });

  it('propagates persistence errors', async () => {
    repository.findPaid.mockReturnValue(errAsync(orderPersistenceFailed()));

    const result = await useCase.execute({ page: 1, pageSize: 10 });

    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error).toEqual(orderPersistenceFailed());
  });
});
