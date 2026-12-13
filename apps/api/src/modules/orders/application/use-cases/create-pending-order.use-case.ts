import { Inject, Injectable } from '@nestjs/common';
import type { ResultAsync } from 'neverthrow';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '../../../products/application/ports/persistence/product.repository.port.js';
import type { CreatePendingOrderCommand } from '../commands/index.js';
import {
  buildPersistPendingOrderCommand,
  validateOrderItems,
} from '../helpers/index.js';
import {
  ORDER_REPOSITORY_PORT,
  OrderRepositoryPort,
} from '../ports/persistence/order.repository.port.js';
import {
  orderPersistenceFailed,
  type OrderError,
} from '../../domain/errors/index.js';
import type { CreatePendingOrderResponse } from '../../domain/responses/index.js';

@Injectable()
export class CreatePendingOrderUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
    @Inject(ORDER_REPOSITORY_PORT)
    private readonly orderRepository: OrderRepositoryPort,
  ) {}

  execute(
    command: CreatePendingOrderCommand,
  ): ResultAsync<CreatePendingOrderResponse, OrderError> {
    const productUids = command.items.map((item) => item.productUid);

    return this.orderRepository
      .releaseExpiredReservations()
      .andThen(() =>
        this.productRepository
          .findManyByUids(productUids)
          .mapErr(() => orderPersistenceFailed()),
      )
      .andThen((products) => validateOrderItems(command.items, products))
      .map((productsByUid) =>
        buildPersistPendingOrderCommand({
          command,
          productsByUid,
        }),
      )
      .andThen((persistCommand) =>
        this.orderRepository.createPending(persistCommand),
      );
  }
}
