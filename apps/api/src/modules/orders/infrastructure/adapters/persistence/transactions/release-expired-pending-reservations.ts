import {
  OrderStatusCode,
  TransactionStatusCode,
} from '@checkout-flow/catalog';
import type { TransactionClient } from '../../../../../common/domain/types/index.js';
import type { PrismaService } from '../../../../../../prisma/prisma.service.js';
import { releaseProductStockReservation } from '../../../../../products/infrastructure/adapters/persistence/transactions/stock-reservation.js';

export const PENDING_RESERVATION_TTL_MS = 30 * 60 * 1000;

export const releaseExpiredPendingReservations = async (
  client: TransactionClient | PrismaService,
): Promise<void> => {
  const [cancelledStatus, pendingStatus, voidedTxStatus] = await Promise.all([
    client.orderStatus.findUnique({
      where: { code: OrderStatusCode.CANCELLED },
    }),
    client.orderStatus.findUnique({
      where: { code: OrderStatusCode.PENDING },
    }),
    client.transactionStatus.findUnique({
      where: { code: TransactionStatusCode.VOIDED },
    }),
  ]);

  if (!cancelledStatus || !pendingStatus || !voidedTxStatus) {
    return;
  }

  const cutoff = new Date(Date.now() - PENDING_RESERVATION_TTL_MS);
  const expiredOrders = await client.order.findMany({
    where: {
      createdAt: { lt: cutoff },
      orderStatusId: pendingStatus.id,
    },
    include: { items: true },
  });

  for (const order of expiredOrders) {
    const processingInFlight = await client.transaction.findFirst({
      where: {
        orderId: order.id,
        transactionStatus: { code: TransactionStatusCode.PROCESSING },
      },
      select: { id: true },
    });

    // Do not cancel while a pay attempt is charging the gateway.
    if (processingInFlight) {
      continue;
    }

    const pendingTransactions = await client.transaction.findMany({
      where: {
        orderId: order.id,
        transactionStatus: { code: TransactionStatusCode.PENDING },
      },
    });

    if (pendingTransactions.some((transaction) => transaction.providerRef)) {
      continue;
    }

    const claimed = await client.order.updateMany({
      where: {
        id: order.id,
        orderStatusId: pendingStatus.id,
      },
      data: { orderStatusId: cancelledStatus.id },
    });

    if (claimed.count !== 1) {
      continue;
    }

    for (const item of order.items) {
      const released = await releaseProductStockReservation(
        client,
        item.productId,
        item.quantity,
      );
      if (released.count !== 1) {
        throw new Error('Failed to release expired stock reservation');
      }
    }

    for (const pendingTransaction of pendingTransactions) {
      await client.transaction.update({
        where: { id: pendingTransaction.id },
        data: {
          transactionStatusId: voidedTxStatus.id,
          idempotencyKey: `expired:${pendingTransaction.id}`,
        },
      });
    }
  }
};
