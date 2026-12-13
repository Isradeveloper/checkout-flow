import type { CreatePendingOrderResponse } from '../../domain/responses/index.js';

export const toCreatePendingOrderResponse = (
  result: CreatePendingOrderResponse,
) => {
  const { order, transaction } = result;

  return {
    orderUid: order.uid,
    orderNumber: order.number,
    transactionUid: transaction.uid,
    status: order.status.code,
    currency: order.currency,
    items: order.items.map((item) => ({
      productUid: item.productUid,
      productName: item.productName,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      subtotal: item.subtotal,
    })),
    subtotal: order.subtotal,
    baseFee: order.baseFee,
    deliveryFee: order.deliveryFee,
    total: order.total,
  };
};
