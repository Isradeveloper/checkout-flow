import type { DeliverySnapshot } from '../../../orders/application/commands/finalize-payment.command.js';

export type PayTransactionCardCommand = {
  number: string;
  holderName: string;
  expiry: string;
  cvv: string;
  installments: number;
};

export type PayTransactionCommand = {
  transactionUid: string;
  card: PayTransactionCardCommand;
  delivery: DeliverySnapshot;
};
