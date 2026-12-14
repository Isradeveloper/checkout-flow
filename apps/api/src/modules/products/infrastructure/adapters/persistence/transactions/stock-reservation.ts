import type { DbClient } from '../../../../../common/domain/types/index.js';

export const reserveProductStock = (
  tx: DbClient,
  productId: number,
  quantity: number,
  maxReservedInclusive: number,
) =>
  tx.product.updateMany({
    where: {
      id: productId,
      deletedAt: null,
      reservedStock: { lte: maxReservedInclusive },
    },
    data: {
      reservedStock: { increment: quantity },
    },
  });

export const releaseProductStockReservation = (
  tx: DbClient,
  productId: number,
  quantity: number,
) =>
  tx.product.updateMany({
    where: {
      id: productId,
      reservedStock: { gte: quantity },
    },
    data: {
      reservedStock: { decrement: quantity },
    },
  });

export const commitProductStockReservation = (
  tx: DbClient,
  productId: number,
  quantity: number,
) =>
  tx.product.updateMany({
    where: {
      id: productId,
      stock: { gte: quantity },
      reservedStock: { gte: quantity },
    },
    data: {
      stock: { decrement: quantity },
      reservedStock: { decrement: quantity },
    },
  });
