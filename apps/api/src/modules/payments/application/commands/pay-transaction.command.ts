import type { DeliverySnapshot } from '../../../orders/application/commands/finalize-payment.command.js';

export type PayTransactionCommand = {
  transactionUid: string;
  cardToken: string;
  installments: number;
  acceptanceToken: string;
  acceptPersonalAuth: string;
  delivery: DeliverySnapshot;
};
