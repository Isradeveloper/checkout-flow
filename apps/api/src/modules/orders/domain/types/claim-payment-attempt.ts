import type { PayableTransaction } from './payable-transaction.js';
import type { PayTransactionResponse } from '../responses/pay-transaction.response.js';

export type ClaimPaymentAttemptResult =
  | {
      outcome: 'claimed';
      payable: PayableTransaction;
    }
  | {
      outcome: 'replayed';
      response: PayTransactionResponse;
    };
