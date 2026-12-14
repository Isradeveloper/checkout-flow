import type { DbClient } from '../../../../../common/domain/types/index.js';
import { commitProductStockReservation } from '../../../../../products/infrastructure/adapters/persistence/transactions/stock-reservation.js';

type OrderItemQuantity = {
  productId: number;
  quantity: number;
};

/** Aggregates line quantities and commits soft reservations into physical stock. */
export const commitOrderItemReservations = async (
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
    const committed = await commitProductStockReservation(
      client,
      productId,
      quantity,
    );
    if (committed.count !== 1) {
      throw new Error('Failed to commit order stock reservation');
    }
  }
};
