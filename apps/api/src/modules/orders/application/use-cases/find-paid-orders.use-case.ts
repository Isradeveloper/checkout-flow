import { Inject, Injectable } from '@nestjs/common';
import { errAsync, type ResultAsync } from 'neverthrow';
import type { PaginatedResult } from '../../../common/domain/types/index.js';
import { isValidPaginationQuery } from '../../../common/domain/types/pagination.js';
import type { ListPaidOrdersCommand } from '../commands/index.js';
import {
  invalidOrderPagination,
  type OrderError,
} from '../../domain/errors/index.js';
import type { Order } from '../../domain/entities/order.entity.js';
import {
  ORDER_REPOSITORY_PORT,
  OrderRepositoryPort,
} from '../ports/persistence/order.repository.port.js';

@Injectable()
export class FindPaidOrdersUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY_PORT)
    private readonly orderRepository: OrderRepositoryPort,
  ) {}

  execute(
    command: ListPaidOrdersCommand,
  ): ResultAsync<PaginatedResult<Order>, OrderError> {
    if (!isValidPaginationQuery(command)) {
      return errAsync(invalidOrderPagination());
    }

    return this.orderRepository.findPaid(command);
  }
}
