import type { TransactionDetailResponse } from '../../../orders/domain/responses/index.js';

export const toTransactionDetailResponse = (
  detail: TransactionDetailResponse,
) => {
  const { order, payment, transaction } = detail;

  return {
    transactionUid: transaction.uid,
    status: transaction.status.code,
    provider: transaction.paymentProvider.code,
    providerRef: transaction.providerRef,
    installments: transaction.installments,
    cardLast4: transaction.cardLast4,
    cardExpMonth: transaction.cardExpMonth,
    cardExpYear: transaction.cardExpYear,
    orderUid: order.uid,
    orderNumber: order.number,
    orderStatus: order.status.code,
    paymentUid: payment.uid,
    amount: payment.amount,
    currency: payment.currency,
    createdAt: transaction.createdAt,
    updatedAt: transaction.updatedAt,
  };
};
