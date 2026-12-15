import type { DeliverySnapshot } from '../../../orders/application/commands/finalize-payment.command.js';

export type PayTransactionCommand = {
  transactionUid: string;
  cardToken: string;
  installments: number;
  acceptanceToken: string;
  acceptPersonalAuth: string;
  delivery: DeliverySnapshot;
  /** Masked card metadata reported by the client (last4 + expiry). Never PAN/CVV. */
  cardLast4?: string | null;
  cardExpMonth?: number | null;
  cardExpYear?: number | null;
};
