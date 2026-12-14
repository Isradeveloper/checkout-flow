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
    installments: dto.card.installments,
  },
  delivery: {
    firstName: dto.delivery.firstName,
    lastName: dto.delivery.lastName,
    email: dto.delivery.email,
    phone: dto.delivery.phone,
    identificationTypeCode: dto.delivery.identificationTypeCode,
    identificationNumber: dto.delivery.identificationNumber.trim(),
    address: dto.delivery.address,
    city: dto.delivery.city,
    state: dto.delivery.state ?? null,
    zip: dto.delivery.zip ?? null,
    country: dto.delivery.country ?? null,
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
