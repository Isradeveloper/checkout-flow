import { describe, expect, it, vi } from 'vitest';
import { releaseOrderItemReservations } from './release-order-item-reservations.js';

describe('releaseOrderItemReservations', () => {
  it('aggregates quantities per product and releases reserved stock', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const client = { product: { updateMany } };

    await releaseOrderItemReservations(client as never, [
      { productId: 1, quantity: 2 },
      { productId: 2, quantity: 1 },
      { productId: 1, quantity: 3 },
    ]);

    expect(updateMany).toHaveBeenCalledTimes(2);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 1, reservedStock: { gte: 5 } },
      data: { reservedStock: { decrement: 5 } },
    });
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 2, reservedStock: { gte: 1 } },
      data: { reservedStock: { decrement: 1 } },
    });
  });

  it('throws when a reservation cannot be released', async () => {
    const client = {
      product: {
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
    };

    await expect(
      releaseOrderItemReservations(client as never, [
        { productId: 1, quantity: 1 },
      ]),
    ).rejects.toThrow('Failed to release order stock reservation');
  });
});
