import type { ResultAsync } from 'neverthrow';
import type {
  FinalizePaymentCommand,
  PersistPendingOrderCommand,
} from '../../commands/index.js';
import type { OrderError } from '../../../domain/errors/index.js';
import type {
  CreatePendingOrderResponse,
  OrderDetailResponse,
  PayTransactionResponse,
  TransactionDetailResponse,
} from '../../../domain/responses/index.js';
import type { PaginatedResult } from '../../../../common/domain/types/index.js';
import type { ListPaidOrdersCommand } from '../../commands/index.js';
import type { Order } from '../../../domain/entities/order.entity.js';
import type {
  ClaimPaymentAttemptResult,
  PayableTransaction,
} from '../../../domain/types/index.js';

export abstract class OrderRepositoryPort {
  abstract releaseExpiredReservations(): ResultAsync<void, OrderError>;

  abstract createPending(
    command: PersistPendingOrderCommand,
  ): ResultAsync<CreatePendingOrderResponse, OrderError>;

  abstract findTransactionForPayment(
    transactionUid: string,
  ): ResultAsync<PayableTransaction | null, OrderError>;

  /** Atomically claims PENDING→PROCESSING when order is still PENDING. */
  abstract claimPaymentAttempt(
    transactionUid: string,
  ): ResultAsync<ClaimPaymentAttemptResult, OrderError>;

  /** Returns PROCESSING→PENDING after a failed gateway call so the client can retry. */
  abstract releasePaymentAttempt(
    transactionId: number,
  ): ResultAsync<void, OrderError>;

  abstract saveProviderRefWhileProcessing(
    transactionId: number,
    providerRef: string,
  ): ResultAsync<void, OrderError>;

  abstract finalizePayment(
    command: FinalizePaymentCommand,
  ): ResultAsync<PayTransactionResponse, OrderError>;

  abstract findDetailByUid(
    orderUid: string,
  ): ResultAsync<OrderDetailResponse | null, OrderError>;

  abstract findTransactionDetailByUid(
    transactionUid: string,
  ): ResultAsync<TransactionDetailResponse | null, OrderError>;

  abstract findPaid(
    command: ListPaidOrdersCommand,
  ): ResultAsync<PaginatedResult<Order>, OrderError>;
}

export const ORDER_REPOSITORY_PORT = 'ORDER_REPOSITORY_PORT';
