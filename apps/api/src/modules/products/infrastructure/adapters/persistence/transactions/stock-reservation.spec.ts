import { describe, expect, it, vi } from 'vitest';
import {
  commitProductStockReservation,
  releaseProductStockReservation,
  reserveProductStock,
} from './stock-reservation.js';

const makeClient = () => {
  const updateMany = vi.fn().mockResolvedValue({ count: 1 });
  return { client: { product: { updateMany } } as never, updateMany };
};

describe('stock reservation transactions', () => {
  it('reserveProductStock uses guarded updateMany', async () => {
    const { client, updateMany } = makeClient();
    await reserveProductStock(client, 7, 2, 10);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 7, deletedAt: null, reservedStock: { lte: 10 } },
      data: { reservedStock: { increment: 2 } },
    });
  });

  it('releaseProductStockReservation decrements reserved', async () => {
    const { client, updateMany } = makeClient();
    await releaseProductStockReservation(client, 7, 2);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 7, reservedStock: { gte: 2 } },
      data: { reservedStock: { decrement: 2 } },
    });
  });

  it('commitProductStockReservation decrements stock and reserved', async () => {
    const { client, updateMany } = makeClient();
    await commitProductStockReservation(client, 7, 2);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 7, stock: { gte: 2 }, reservedStock: { gte: 2 } },
      data: {
        stock: { decrement: 2 },
        reservedStock: { decrement: 2 },
      },
    });
  });
});
