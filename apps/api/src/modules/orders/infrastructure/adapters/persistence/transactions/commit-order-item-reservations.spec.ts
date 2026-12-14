import { describe, expect, it, vi } from 'vitest';
import { commitOrderItemReservations } from './commit-order-item-reservations.js';

describe('commitOrderItemReservations', () => {
  it('aggregates quantities per product and commits reserved stock', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const client = { product: { updateMany } };

    await commitOrderItemReservations(client as never, [
      { productId: 1, quantity: 2 },
      { productId: 2, quantity: 1 },
      { productId: 1, quantity: 3 },
    ]);

    expect(updateMany).toHaveBeenCalledTimes(2);
    expect(updateMany).toHaveBeenCalledWith({
      where: {
        id: 1,
        stock: { gte: 5 },
        reservedStock: { gte: 5 },
      },
      data: {
        stock: { decrement: 5 },
        reservedStock: { decrement: 5 },
      },
    });
    expect(updateMany).toHaveBeenCalledWith({
      where: {
        id: 2,
        stock: { gte: 1 },
        reservedStock: { gte: 1 },
      },
      data: {
        stock: { decrement: 1 },
        reservedStock: { decrement: 1 },
      },
    });
  });

  it('throws when a reservation cannot be committed', async () => {
    const client = {
      product: {
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
    };

    await expect(
      commitOrderItemReservations(client as never, [
        { productId: 1, quantity: 1 },
      ]),
    ).rejects.toThrow('Failed to commit order stock reservation');
  });
});
