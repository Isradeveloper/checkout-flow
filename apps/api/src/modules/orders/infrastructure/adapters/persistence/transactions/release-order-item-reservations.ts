import type { TransactionClient } from '../../../../../common/domain/types/index.js';
import type { PrismaService } from '../../../../../../prisma/prisma.service.js';
import { releaseProductStockReservation } from '../../../../../products/infrastructure/adapters/persistence/transactions/stock-reservation.js';

type OrderItemQuantity = {
  productId: number;
  quantity: number;
};

type DbClient = TransactionClient | PrismaService;

/** Aggregates line quantities and releases soft reservations for a failed/cancelled order. */
export const releaseOrderItemReservations = async (
  client: DbClient,
  items: ReadonlyArray<OrderItemQuantity>,
): Promise<void> => {
  const quantityByProductId = new Map<number, number>();

  for (const item of items) {
    quantityByProductId.set(
      item.productId,
      (quantityByProductId.get(item.productId) ?? 0) + item.quantity,
    );
  }

  for (const [productId, quantity] of quantityByProductId) {
    const released = await releaseProductStockReservation(
      client,
      productId,
      quantity,
    );
    if (released.count !== 1) {
      throw new Error('Failed to release order stock reservation');
    }
  }
};
