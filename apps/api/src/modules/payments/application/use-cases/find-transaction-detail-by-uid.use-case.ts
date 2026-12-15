import { Inject, Injectable } from '@nestjs/common';
import { err, ok, type ResultAsync } from 'neverthrow';
import {
  ORDER_REPOSITORY_PORT,
  OrderRepositoryPort,
} from '../../../orders/application/ports/persistence/order.repository.port.js';
import type { OrderError } from '../../../orders/domain/errors/index.js';
import type { TransactionDetailResponse } from '../../../orders/domain/responses/index.js';
import { PaymentErrorCode, type PaymentError } from '../../domain/errors/index.js';

export type FindTransactionDetailError = OrderError | PaymentError;

@Injectable()
export class FindTransactionDetailByUidUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY_PORT)
    private readonly orderRepository: OrderRepositoryPort,
  ) {}

  execute(
    transactionUid: string,
  ): ResultAsync<TransactionDetailResponse, FindTransactionDetailError> {
    return this.orderRepository
      .findTransactionDetailByUid(transactionUid)
      .andThen((detail) =>
        detail
          ? ok(detail)
          : err({
              code: PaymentErrorCode.TRANSACTION_NOT_FOUND,
              message: 'Transaction not found',
            } satisfies PaymentError),
      )
      .mapErr((error) => error as FindTransactionDetailError);
  }
}
