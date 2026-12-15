import { Inject, Injectable } from '@nestjs/common';
import type { ResultAsync } from 'neverthrow';
import type { OrderError } from '../../domain/errors/index.js';
import type { OrderDetailResponse } from '../../domain/responses/index.js';
import { requireOrderDetail } from '../helpers/index.js';
import {
  ORDER_REPOSITORY_PORT,
  OrderRepositoryPort,
} from '../ports/persistence/order.repository.port.js';

@Injectable()
export class FindOrderDetailByUidUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY_PORT)
    private readonly orderRepository: OrderRepositoryPort,
  ) {}

  execute(
    orderUid: string,
  ): ResultAsync<OrderDetailResponse, OrderError> {
    return requireOrderDetail(this.orderRepository.findDetailByUid(orderUid));
  }
}
