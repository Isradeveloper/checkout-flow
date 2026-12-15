import { errAsync, okAsync } from 'neverthrow';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OrderRepositoryPort } from '../../../orders/application/ports/persistence/order.repository.port.js';
import { orderPersistenceFailed } from '../../../orders/domain/errors/index.js';
import { PaymentErrorCode } from '../../domain/errors/index.js';
import { FindTransactionDetailByUidUseCase } from './find-transaction-detail-by-uid.use-case.js';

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
  order: { uid: 'o1' },
  payment: { uid: 'pay-1' },
  transaction: { uid: 'tx-1' },
};

describe('FindTransactionDetailByUidUseCase', () => {
  let repository: FakeOrderRepository;
  let useCase: FindTransactionDetailByUidUseCase;

  beforeEach(() => {
    repository = new FakeOrderRepository();
    useCase = new FindTransactionDetailByUidUseCase(repository);
  });

  it('returns detail when found', async () => {
    repository.findTransactionDetailByUid.mockReturnValue(okAsync(detail));

    const result = await useCase.execute('tx-1');

    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value.transaction.uid).toBe('tx-1');
  });

  it('returns TRANSACTION_NOT_FOUND payment error on null', async () => {
    repository.findTransactionDetailByUid.mockReturnValue(okAsync(null));

    const result = await useCase.execute('missing');

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.code).toBe(PaymentErrorCode.TRANSACTION_NOT_FOUND);
    }
  });

  it('propagates order persistence errors', async () => {
    repository.findTransactionDetailByUid.mockReturnValue(
      errAsync(orderPersistenceFailed()),
    );

    const result = await useCase.execute('tx-1');

    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error).toEqual(orderPersistenceFailed());
  });
});
