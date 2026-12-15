import { describe, expect, it, vi } from 'vitest';
import {
  EXPIRED_RESERVATION_BATCH_SIZE,
  releaseExpiredPendingReservations,
} from './release-expired-pending-reservations.js';

const makeClient = (overrides: Record<string, unknown> = {}) => {
  const client = {
    orderStatus: {
      findUnique: vi.fn(async ({ where }: { where: { code: string } }) =>
        where.code === 'CANCELLED'
          ? { id: 9 }
          : where.code === 'PENDING'
            ? { id: 1 }
            : null,
      ),
    },
    transactionStatus: {
      findUnique: vi.fn().mockResolvedValue({ id: 5 }),
    },
    order: {
      findMany: vi.fn().mockResolvedValue([]),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    transaction: {
      findFirst: vi.fn().mockResolvedValue(null),
      findMany: vi.fn().mockResolvedValue([]),
      update: vi.fn().mockResolvedValue({}),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    payment: { update: vi.fn().mockResolvedValue({}) },
    product: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    ...overrides,
  };
  return client;
};

describe('releaseExpiredPendingReservations', () => {
  it('returns early when catalog statuses are missing', async () => {
    const client = makeClient();
    (client.orderStatus.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue(null);

    await releaseExpiredPendingReservations(client as never);

    expect(client.order.findMany).not.toHaveBeenCalled();
  });

  it('bounds the expired scan to one batch, oldest first', async () => {
    const client = makeClient();

    await releaseExpiredPendingReservations(client as never);

    expect(client.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: { createdAt: 'asc' },
        take: EXPIRED_RESERVATION_BATCH_SIZE,
      }),
    );
  });

  it('honours an explicit batch size', async () => {
    const client = makeClient();

    await releaseExpiredPendingReservations(client as never, 5);

    expect(client.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 5 }),
    );
  });

  it('cancels expired orders, releases stock, voids transactions and expires idempotency key', async () => {
    const client = makeClient();
    client.order.findMany.mockResolvedValue([
      { id: 10, payment: { id: 20 }, items: [{ productId: 1, quantity: 2 }] },
    ]);
    client.transaction.findMany.mockResolvedValue([{ id: 30, providerRef: null }]);

    await releaseExpiredPendingReservations(client as never);

    expect(client.order.updateMany).toHaveBeenCalledWith({
      where: { id: 10, orderStatusId: 1 },
      data: { orderStatusId: 9 },
    });
    expect(client.product.updateMany).toHaveBeenCalled();
    expect(client.transaction.updateMany).toHaveBeenCalledWith({
      where: { id: { in: [30] } },
      data: { transactionStatusId: 5 },
    });
    expect(client.payment.update).toHaveBeenCalledWith({
      where: { id: 20 },
      data: { idempotencyKey: 'expired:20' },
    });
  });

  it('skips orders with a PROCESSING transaction in flight', async () => {
    const client = makeClient();
    client.order.findMany.mockResolvedValue([
      { id: 10, payment: { id: 20 }, items: [] },
    ]);
    client.transaction.findFirst.mockResolvedValue({ id: 99 });

    await releaseExpiredPendingReservations(client as never);

    expect(client.order.updateMany).not.toHaveBeenCalled();
  });

  it('skips orders whose pending transaction already has a providerRef', async () => {
    const client = makeClient();
    client.order.findMany.mockResolvedValue([
      { id: 10, payment: { id: 20 }, items: [] },
    ]);
    client.transaction.findMany.mockResolvedValue([{ id: 30, providerRef: 'ref-1' }]);

    await releaseExpiredPendingReservations(client as never);

    expect(client.order.updateMany).not.toHaveBeenCalled();
  });

  it('skips orders lost to a concurrent claim (count 0)', async () => {
    const client = makeClient();
    client.order.findMany.mockResolvedValue([
      { id: 10, payment: { id: 20 }, items: [] },
    ]);
    client.transaction.findMany.mockResolvedValue([{ id: 30, providerRef: null }]);
    client.order.updateMany.mockResolvedValue({ count: 0 });

    await releaseExpiredPendingReservations(client as never);

    expect(client.transaction.updateMany).not.toHaveBeenCalled();
  });

  it('handles orders without payment relation', async () => {
    const client = makeClient();
    client.order.findMany.mockResolvedValue([
      { id: 10, payment: null, items: [] },
    ]);
    client.transaction.findMany.mockResolvedValue([]);

    await releaseExpiredPendingReservations(client as never);

    expect(client.payment.update).not.toHaveBeenCalled();
  });
});
