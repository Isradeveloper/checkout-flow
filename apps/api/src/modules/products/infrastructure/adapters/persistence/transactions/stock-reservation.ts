import type { TransactionClient } from '../../../../../common/domain/types/index.js';
import type { PrismaService } from '../../../../../../prisma/prisma.service.js';

type DbClient = TransactionClient | PrismaService;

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
