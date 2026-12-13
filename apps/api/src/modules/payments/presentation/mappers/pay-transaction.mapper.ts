import type { PayTransactionResponse } from '../../../orders/domain/responses/index.js';
import type { PayTransactionCommand } from '../../application/commands/index.js';
import type { PayTransactionDto } from '../dtos/index.js';

export const toPayTransactionCommand = (
  transactionUid: string,
  dto: PayTransactionDto,
): PayTransactionCommand => ({
  transactionUid,
  card: {
    number: dto.card.number,
    holderName: dto.card.holderName,
    expiry: dto.card.expiry,
    cvv: dto.card.cvv,
  },
});

export const toPayTransactionResponse = (result: PayTransactionResponse) => {
  const { order, transaction } = result;

  return {
    orderUid: order.uid,
    orderNumber: order.number,
    orderStatus: order.status.code,
    transactionUid: transaction.uid,
    transactionStatus: transaction.status.code,
    providerRef: transaction.providerRef,
    currency: transaction.currency,
    amount: transaction.amount,
    replayed: result.replayed,
  };
};
