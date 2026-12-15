import {
  OrderStatusCode,
  TransactionStatusCode,
} from '@checkout-flow/catalog';
import type { DbClient } from '../../../../../common/domain/types/index.js';
import { releaseOrderItemReservations } from './release-order-item-reservations.js';

export const PENDING_RESERVATION_TTL_MS = 30 * 60 * 1000;

/** Maximum expired orders one cleanup transaction may process. */
export const EXPIRED_RESERVATION_BATCH_SIZE = 25;

/**
 * Cancels expired PENDING orders and releases their stock reservations.
 *
 * Must run inside a single interactive transaction, so the caller bounds the
 * batch with {@link EXPIRED_RESERVATION_BATCH_SIZE}: one transaction must
 * never scan or mutate an unbounded number of rows (Prisma P2028).
 * Leftover expired orders are picked up by the next checkout/product read.
 */
export const releaseExpiredPendingReservations = async (
  client: DbClient,
  batchSize: number = EXPIRED_RESERVATION_BATCH_SIZE,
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
    orderBy: { createdAt: 'asc' },
    take: Math.max(1, Math.floor(batchSize)),
  });

  for (const order of expiredOrders) {
    await releaseExpiredPendingOrder(
      client,
      order,
      pendingStatus.id,
      cancelledStatus.id,
      voidedTxStatus.id,
    );
  }
};

type ExpiredPendingOrder = {
  id: number;
  items: ReadonlyArray<{ productId: number; quantity: number }>;
  payment: { id: number } | null;
};

const releaseExpiredPendingOrder = async (
  client: DbClient,
  order: ExpiredPendingOrder,
  pendingStatusId: number,
  cancelledStatusId: number,
  voidedTxStatusId: number,
): Promise<void> => {
  const [processingInFlight, pendingTransactions] = await Promise.all([
    client.transaction.findFirst({
      where: {
        payment: { orderId: order.id },
        transactionStatus: { code: TransactionStatusCode.PROCESSING },
      },
      select: { id: true },
    }),
    client.transaction.findMany({
      where: {
        payment: { orderId: order.id },
        transactionStatus: { code: TransactionStatusCode.PENDING },
      },
      select: { id: true, providerRef: true },
    }),
  ]);

  // Do not cancel while a pay attempt is charging the gateway, nor when a
  // pending transaction already reached the provider (providerRef set).
  if (processingInFlight || pendingTransactions.some((t) => t.providerRef)) {
    return;
  }

  const claimed = await client.order.updateMany({
    where: {
      id: order.id,
      orderStatusId: pendingStatusId,
    },
    data: { orderStatusId: cancelledStatusId },
  });

  if (claimed.count !== 1) {
    return;
  }

  await releaseOrderItemReservations(client, order.items);

  await Promise.all([
    pendingTransactions.length > 0
      ? client.transaction.updateMany({
          where: { id: { in: pendingTransactions.map((t) => t.id) } },
          data: { transactionStatusId: voidedTxStatusId },
        })
      : Promise.resolve({ count: 0 }),
    order.payment
      ? client.payment.update({
          where: { id: order.payment.id },
          data: { idempotencyKey: `expired:${order.payment.id}` },
        })
      : Promise.resolve(null),
  ]);
};
