import type { ResultAsync } from 'neverthrow';
import type { PersistPendingOrderCommand } from '../../commands/index.js';
import type { OrderError } from '../../../domain/errors/index.js';
import type { CreatePendingOrderResponse } from '../../../domain/responses/index.js';

export abstract class OrderRepositoryPort {
  abstract releaseExpiredReservations(): ResultAsync<void, OrderError>;

  abstract createPending(
    command: PersistPendingOrderCommand,
  ): ResultAsync<CreatePendingOrderResponse, OrderError>;
}

export const ORDER_REPOSITORY_PORT = 'ORDER_REPOSITORY_PORT';
