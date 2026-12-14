import {
  OrderStatusCode,
  TransactionStatusCode,
} from '@checkout-flow/catalog';
import type { DbClient } from '../../../../../common/domain/types/index.js';
import { releaseOrderItemReservations } from './release-order-item-reservations.js';

export const PENDING_RESERVATION_TTL_MS = 30 * 60 * 1000;

export const releaseExpiredPendingReservations = async (
  client: DbClient,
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
    include: { items: true, payment: true },
  });

  for (const order of expiredOrders) {
    const processingInFlight = await client.transaction.findFirst({
      where: {
        payment: { orderId: order.id },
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
        payment: { orderId: order.id },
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

    await releaseOrderItemReservations(client, order.items);

    for (const pendingTransaction of pendingTransactions) {
      await client.transaction.update({
        where: { id: pendingTransaction.id },
        data: {
          transactionStatusId: voidedTxStatus.id,
        },
      });
    }

    if (order.payment) {
      await client.payment.update({
        where: { id: order.payment.id },
        data: { idempotencyKey: `expired:${order.payment.id}` },
      });
    }
  }
};