import {
  OrderStatusCode,
  PaymentProviderCode,
  TransactionStatusCode,
  TransactionTypeCode,
  calculateOrderTotals,
} from '@checkout-flow/catalog';
import { Prisma } from '#prisma';
import { Injectable } from '@nestjs/common';
import { ResultAsync } from 'neverthrow';
import type {
  DbClient,
  TransactionClient,
} from '../../../../common/domain/types/index.js';
import { isPrismaException } from '../../../../common/infrastructure/prisma/is-prisma-exception.js';
import { upsertCustomerByIdentification } from '../../../../customers/infrastructure/adapters/persistence/transactions/upsert-customer-by-identification.js';
import { reserveProductStock } from '../../../../products/infrastructure/adapters/persistence/transactions/stock-reservation.js';
import { PrismaService } from '../../../../../prisma/prisma.service.js';
import { commitOrderItemReservations } from './transactions/commit-order-item-reservations.js';
import { createOrderDelivery } from './transactions/create-order-delivery.js';
import { releaseExpiredPendingReservations } from './transactions/release-expired-pending-reservations.js';
import { releaseOrderItemReservations } from './transactions/release-order-item-reservations.js';
import type {
  FinalizePaymentCommand,
  PersistPendingOrderCommand,
} from '../../../application/commands/index.js';
import { OrderRepositoryPort } from '../../../application/ports/persistence/order.repository.port.js';
import {
  OrderErrorCode,
  idempotencyKeyReused,
  insufficientStockIssue,
  orderItemsInvalid,
  orderPersistenceFailed,
  orderStatusNotFound,
  paymentProviderNotFound,
  priceMismatchIssue,
  productNotFoundIssue,
  transactionNotFound,
  transactionNotPayable,
  transactionStatusNotFound,
  transactionTypeNotFound,
  type OrderError,
  type OrderItemIssue,
} from '../../../domain/errors/index.js';
import type {
  CreatePendingOrderResponse,
  PayTransactionResponse,
} from '../../../domain/responses/index.js';
import type {
  ClaimPaymentAttemptResult,
  LockedProduct,
  PayableTransaction,
  PendingOrderCatalogIds,
} from '../../../domain/types/index.js';
import { buildOrderNumber } from '../../../domain/utils/build-order-number.js';
import { pricesEqual } from '../../../domain/utils/prices-equal.js';
import {
  mapPrismaOrderToDomain,
  mapPrismaTransactionToDomain,
} from './mappers/order.mapper.js';

const orderInclude = {
  orderStatus: true,
  items: {
    include: {
      product: {
        select: { uid: true },
      },
    },
  },
} as const;

const transactionInclude = {
  transactionStatus: true,
  paymentProvider: true,
} as const;

@Injectable()
export class PrismaOrderRepository extends OrderRepositoryPort {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  releaseExpiredReservations(): ResultAsync<void, OrderError> {
    return ResultAsync.fromPromise(
      this.prisma.$transaction(async (tx) => {
        await releaseExpiredPendingReservations(tx);
      }),
      (cause) => this.mapPersistenceError(cause),
    );
  }

  createPending(
    command: PersistPendingOrderCommand,
  ): ResultAsync<CreatePendingOrderResponse, OrderError> {
    return ResultAsync.fromPromise(
      this.persistPending(command),
      (cause) => this.mapPersistenceError(cause),
    );
  }

  findTransactionForPayment(
    transactionUid: string,
  ): ResultAsync<PayableTransaction | null, OrderError> {
    return ResultAsync.fromPromise(
      this.loadPayableTransaction(transactionUid),
      (cause) => this.mapPersistenceError(cause),
    );
  }

  claimPaymentAttempt(
    transactionUid: string,
  ): ResultAsync<ClaimPaymentAttemptResult, OrderError> {
    return ResultAsync.fromPromise(
      this.persistPaymentClaim(transactionUid),
      (cause) => this.mapPersistenceError(cause),
    );
  }

  releasePaymentAttempt(
    transactionId: number,
  ): ResultAsync<void, OrderError> {
    return ResultAsync.fromPromise(
      this.persistPaymentRelease(transactionId),
      (cause) => this.mapPersistenceError(cause),
    );
  }

  finalizePayment(
    command: FinalizePaymentCommand,
  ): ResultAsync<PayTransactionResponse, OrderError> {
    return ResultAsync.fromPromise(
      this.persistPaymentFinalization(command),
      (cause) => this.mapPersistenceError(cause),
    );
  }

  private async loadPayableTransaction(
    transactionUid: string,
  ): Promise<PayableTransaction | null> {
    const existing = await this.prisma.transaction.findUnique({
      where: { uid: transactionUid },
      include: {
        ...transactionInclude,
        order: { include: orderInclude },
      },
    });

    if (!existing) {
      return null;
    }

    return {
      order: mapPrismaOrderToDomain(existing.order),
      transaction: mapPrismaTransactionToDomain(existing),
    };
  }

  private async persistPaymentClaim(
    transactionUid: string,
  ): Promise<ClaimPaymentAttemptResult> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.transaction.findUnique({
        where: { uid: transactionUid },
        include: {
          ...transactionInclude,
          order: { include: orderInclude },
        },
      });

      if (!existing) {
        throw transactionNotFound();
      }

      const transactionStatusCode = existing.transactionStatus.code;
      const orderStatusCode = existing.order.orderStatus.code;

      if (
        transactionStatusCode === TransactionStatusCode.APPROVED ||
        transactionStatusCode === TransactionStatusCode.DECLINED ||
        transactionStatusCode === TransactionStatusCode.ERROR
      ) {
        return {
          outcome: 'replayed',
          response: {
            order: mapPrismaOrderToDomain(existing.order),
            transaction: mapPrismaTransactionToDomain(existing),
            replayed: true,
          },
        };
      }

      if (transactionStatusCode === TransactionStatusCode.PROCESSING) {
        throw transactionNotPayable();
      }

      if (
        transactionStatusCode !== TransactionStatusCode.PENDING ||
        orderStatusCode !== OrderStatusCode.PENDING
      ) {
        throw transactionNotPayable();
      }

      const [pendingTxStatus, processingTxStatus] = await Promise.all([
        tx.transactionStatus.findUnique({
          where: { code: TransactionStatusCode.PENDING },
        }),
        tx.transactionStatus.findUnique({
          where: { code: TransactionStatusCode.PROCESSING },
        }),
      ]);

      if (!pendingTxStatus || !processingTxStatus) {
        throw transactionStatusNotFound();
      }

      const claimedTx = await tx.transaction.updateMany({
        where: {
          id: existing.id,
          transactionStatusId: pendingTxStatus.id,
        },
        data: {
          transactionStatusId: processingTxStatus.id,
        },
      });

      if (claimedTx.count !== 1) {
        throw transactionNotPayable();
      }

      const claimed = await tx.transaction.findUniqueOrThrow({
        where: { id: existing.id },
        include: {
          ...transactionInclude,
          order: { include: orderInclude },
        },
      });

      if (claimed.order.orderStatus.code !== OrderStatusCode.PENDING) {
        await tx.transaction.updateMany({
          where: {
            id: existing.id,
            transactionStatusId: processingTxStatus.id,
          },
          data: {
            transactionStatusId: pendingTxStatus.id,
          },
        });
        throw transactionNotPayable();
      }

      return {
        outcome: 'claimed',
        payable: {
          order: mapPrismaOrderToDomain(claimed.order),
          transaction: mapPrismaTransactionToDomain(claimed),
        },
      };
    });
  }

  private async persistPaymentRelease(transactionId: number): Promise<void> {
    const [pendingStatus, processingStatus] = await Promise.all([
      this.prisma.transactionStatus.findUnique({
        where: { code: TransactionStatusCode.PENDING },
      }),
      this.prisma.transactionStatus.findUnique({
        where: { code: TransactionStatusCode.PROCESSING },
      }),
    ]);

    if (!pendingStatus || !processingStatus) {
      throw transactionStatusNotFound();
    }

    await this.prisma.transaction.updateMany({
      where: {
        id: transactionId,
        transactionStatusId: processingStatus.id,
      },
      data: {
        transactionStatusId: pendingStatus.id,
      },
    });
  }

  private async persistPaymentFinalization(
    command: FinalizePaymentCommand,
  ): Promise<PayTransactionResponse> {
    const [
      transactionStatus,
      orderStatus,
      processingTxStatus,
      pendingOrderStatus,
    ] = await Promise.all([
      this.prisma.transactionStatus.findUnique({
        where: { code: command.transactionStatusCode },
      }),
      this.prisma.orderStatus.findUnique({
        where: { code: command.orderStatusCode },
      }),
      this.prisma.transactionStatus.findUnique({
        where: { code: TransactionStatusCode.PROCESSING },
      }),
      this.prisma.orderStatus.findUnique({
        where: { code: OrderStatusCode.PENDING },
      }),
    ]);

    if (!transactionStatus) {
      throw transactionStatusNotFound();
    }
    if (!orderStatus) {
      throw orderStatusNotFound();
    }
    if (!processingTxStatus) {
      throw transactionStatusNotFound();
    }
    if (!pendingOrderStatus) {
      throw orderStatusNotFound();
    }

    // Commit the terminal transaction status first so a later order mismatch
    // cannot roll it back to PROCESSING after the provider already charged.
    const claimedTx = await this.prisma.transaction.updateMany({
      where: {
        id: command.transactionId,
        transactionStatusId: processingTxStatus.id,
      },
      data: {
        transactionStatusId: transactionStatus.id,
        providerRef: command.providerRef,
        installments: command.card.installments,
        cardLast4: command.card.cardLast4,
        cardExpMonth: command.card.cardExpMonth,
        cardExpYear: command.card.cardExpYear,
      },
    });

    if (claimedTx.count === 0) {
      const existing = await this.prisma.transaction.findUnique({
        where: { id: command.transactionId },
        include: {
          ...transactionInclude,
          order: { include: orderInclude },
        },
      });

      if (!existing) {
        throw orderPersistenceFailed();
      }

      return {
        order: mapPrismaOrderToDomain(existing.order),
        transaction: mapPrismaTransactionToDomain(existing),
        replayed: true,
      };
    }

    // Order status + stock/delivery side effects must be atomic.
    await this.prisma.$transaction(async (tx) => {
      const claimedOrder = await tx.order.updateMany({
        where: {
          id: command.orderId,
          orderStatusId: pendingOrderStatus.id,
        },
        data: { orderStatusId: orderStatus.id },
      });

      if (claimedOrder.count !== 1) {
        // Terminal tx kept; do not resurrect a non-PENDING order (oversell risk).
        throw transactionNotPayable();
      }

      const order = await tx.order.findUniqueOrThrow({
        where: { id: command.orderId },
        include: { items: true },
      });

      if (command.orderStatusCode === OrderStatusCode.FAILED) {
        await releaseOrderItemReservations(tx, order.items);
        return;
      }

      // APPROVED / PAID: commit physical stock and create delivery together.
      if (!command.delivery) {
        throw orderPersistenceFailed();
      }

      await commitOrderItemReservations(tx, order.items);
      await createOrderDelivery(tx, command.orderId, command.delivery);
    });

    const finalized = await this.prisma.transaction.findUniqueOrThrow({
      where: { id: command.transactionId },
      include: {
        ...transactionInclude,
        order: { include: orderInclude },
      },
    });

    return {
      order: mapPrismaOrderToDomain(finalized.order),
      transaction: mapPrismaTransactionToDomain(finalized),
      replayed: false,
    };
  }

  private async persistPending(
    command: PersistPendingOrderCommand,
  ): Promise<CreatePendingOrderResponse> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const existing = await this.findByIdempotencyKey(
          tx,
          command.idempotencyKey,
          command.requestHash,
        );
        if (existing) {
          return existing;
        }

        const catalogs = await this.resolvePendingCatalogs(tx);
        const customer = await upsertCustomerByIdentification(
          tx,
          command.customer,
        );
        const persistCommand = await this.lockAndRevalidateProducts(
          tx,
          command,
        );

        const order = await this.createOrder(
          tx,
          persistCommand,
          customer.id,
          catalogs.orderStatusId,
        );
        const transaction = await this.createTransaction(tx, {
          orderId: order.id,
          amount: persistCommand.total,
          currency: persistCommand.currency,
          idempotencyKey: persistCommand.idempotencyKey,
          requestHash: persistCommand.requestHash,
          catalogs,
        });

        return {
          order: mapPrismaOrderToDomain(order),
          transaction: mapPrismaTransactionToDomain(transaction),
          replayed: false,
        };
      });
    } catch (cause) {
      if (this.isIdempotencyConflict(cause)) {
        const existing = await this.findByIdempotencyKey(
          this.prisma,
          command.idempotencyKey,
          command.requestHash,
        );
        if (existing) {
          return existing;
        }
      }
      throw cause;
    }
  }

  private async findByIdempotencyKey(
    client: DbClient,
    idempotencyKey: string,
    requestHash: string,
  ): Promise<CreatePendingOrderResponse | null> {
    const existing = await client.transaction.findUnique({
      where: { idempotencyKey },
      include: {
        ...transactionInclude,
        order: { include: orderInclude },
      },
    });

    if (!existing) {
      return null;
    }

    if (existing.requestHash !== requestHash) {
      throw idempotencyKeyReused();
    }

    const isActivePending =
      existing.transactionStatus.code === TransactionStatusCode.PENDING &&
      existing.order.orderStatus.code === OrderStatusCode.PENDING;

    if (isActivePending) {
      return {
        order: mapPrismaOrderToDomain(existing.order),
        transaction: mapPrismaTransactionToDomain(existing),
        replayed: true,
      };
    }

    const isExpiredTerminal =
      existing.transactionStatus.code === TransactionStatusCode.VOIDED ||
      existing.order.orderStatus.code === OrderStatusCode.CANCELLED;

    if (isExpiredTerminal) {
      await client.transaction.update({
        where: { id: existing.id },
        data: { idempotencyKey: `expired:${existing.id}` },
      });
      return null;
    }

    return {
      order: mapPrismaOrderToDomain(existing.order),
      transaction: mapPrismaTransactionToDomain(existing),
      replayed: true,
    };
  }

  private isIdempotencyConflict(cause: unknown): boolean {
    if (
      !(cause instanceof Prisma.PrismaClientKnownRequestError) ||
      cause.code !== 'P2002'
    ) {
      return false;
    }

    const target = cause.meta?.target;
    if (typeof target === 'string') {
      return target.includes('idempotency');
    }
    if (Array.isArray(target)) {
      return target.some(
        (field) => typeof field === 'string' && field.includes('idempotency'),
      );
    }
    return false;
  }

  private async resolvePendingCatalogs(
    tx: TransactionClient,
  ): Promise<PendingOrderCatalogIds> {
    const [orderStatus, transactionStatus, transactionType, paymentProvider] =
      await Promise.all([
        tx.orderStatus.findUnique({
          where: { code: OrderStatusCode.PENDING },
        }),
        tx.transactionStatus.findUnique({
          where: { code: TransactionStatusCode.PENDING },
        }),
        tx.transactionType.findUnique({
          where: { code: TransactionTypeCode.PAYMENT },
        }),
        tx.paymentProvider.findUnique({
          where: { code: PaymentProviderCode.FAKE },
        }),
      ]);

    if (!orderStatus) {
      throw orderStatusNotFound();
    }
    if (!transactionStatus) {
      throw transactionStatusNotFound();
    }
    if (!transactionType) {
      throw transactionTypeNotFound();
    }
    if (!paymentProvider) {
      throw paymentProviderNotFound();
    }

    return {
      orderStatusId: orderStatus.id,
      transactionStatusId: transactionStatus.id,
      transactionTypeId: transactionType.id,
      paymentProviderId: paymentProvider.id,
    };
  }

  private async lockAndRevalidateProducts(
    tx: TransactionClient,
    command: PersistPendingOrderCommand,
  ): Promise<PersistPendingOrderCommand> {
    const productIds = [
      ...new Set(command.items.map((item) => item.productId)),
    ].sort((left, right) => left - right);
    if (productIds.length === 0) {
      return command;
    }

    const lockedRows = await tx.$queryRaw<
      Array<{
        id: number;
        name: string;
        uid: string;
        stock: number;
        reserved_stock: number;
        price: Prisma.Decimal | number | string;
      }>
    >`
      SELECT id, name, uid::text AS uid, stock, reserved_stock, price
      FROM products
      WHERE id IN (${Prisma.join(productIds)})
        AND deleted_at IS NULL
      ORDER BY id
      FOR UPDATE
    `;

    const productsById = new Map<number, LockedProduct>(
      lockedRows.map((row) => [
        row.id,
        {
          id: row.id,
          name: row.name,
          uid: row.uid,
          stock: row.stock,
          reservedStock: row.reserved_stock,
          price: Number(row.price),
        },
      ]),
    );

    const issues: OrderItemIssue[] = [];
    const quantityByProductId = new Map<number, number>();
    const seenMissingProductIds = new Set<number>();

    for (const item of command.items) {
      const product = productsById.get(item.productId);

      if (!product) {
        if (!seenMissingProductIds.has(item.productId)) {
          seenMissingProductIds.add(item.productId);
          issues.push(
            productNotFoundIssue({
              productUid: item.productUid,
              productName: item.productName,
            }),
          );
        }
        continue;
      }

      if (!pricesEqual(item.unitPrice, product.price)) {
        issues.push(
          priceMismatchIssue({
            productUid: product.uid,
            productName: product.name,
            expectedUnitPrice: item.unitPrice,
            currentUnitPrice: product.price,
          }),
        );
      }

      quantityByProductId.set(
        item.productId,
        (quantityByProductId.get(item.productId) ?? 0) + item.quantity,
      );
    }

    for (const [productId, requestedQuantity] of quantityByProductId) {
      const product = productsById.get(productId)!;
      const availableStock = product.stock - product.reservedStock;
      if (requestedQuantity > availableStock) {
        issues.push(
          insufficientStockIssue({
            productUid: product.uid,
            productName: product.name,
            requestedQuantity,
            availableStock,
          }),
        );
      }
    }

    if (issues.length > 0) {
      throw orderItemsInvalid(issues);
    }

    for (const [productId, requestedQuantity] of quantityByProductId) {
      const product = productsById.get(productId)!;
      const availableStock = product.stock - product.reservedStock;
      const updated = await reserveProductStock(
        tx,
        productId,
        requestedQuantity,
        product.stock - requestedQuantity,
      );

      if (updated.count !== 1) {
        throw orderItemsInvalid([
          insufficientStockIssue({
            productUid: product.uid,
            productName: product.name,
            requestedQuantity,
            availableStock,
          }),
        ]);
      }
    }

    const items = command.items.map((item) => {
      const product = productsById.get(item.productId)!;
      const unitPrice = product.price;
      return {
        ...item,
        productName: product.name,
        productUid: product.uid,
        unitPrice,
        subtotal: unitPrice * item.quantity,
      };
    });

    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
    const totals = calculateOrderTotals(subtotal);

    return {
      ...command,
      items,
      subtotal: totals.subtotal,
      baseFee: totals.baseFee,
      deliveryFee: totals.deliveryFee,
      total: totals.total,
    };
  }

  private createOrder(
    tx: TransactionClient,
    command: PersistPendingOrderCommand,
    customerId: number,
    orderStatusId: number,
  ) {
    return tx.order.create({
      data: {
        number: buildOrderNumber(),
        customerId,
        orderStatusId,
        subtotal: command.subtotal,
        baseFee: command.baseFee,
        deliveryFee: command.deliveryFee,
        total: command.total,
        currency: command.currency,
        items: {
          create: command.items.map((item) => ({
            productId: item.productId,
            productName: item.productName,
            productSku: item.productSku,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal: item.subtotal,
          })),
        },
      },
      include: orderInclude,
    });
  }

  private createTransaction(
    tx: TransactionClient,
    params: {
      orderId: number;
      amount: number;
      currency: string;
      idempotencyKey: string;
      requestHash: string;
      catalogs: PendingOrderCatalogIds;
    },
  ) {
    return tx.transaction.create({
      data: {
        orderId: params.orderId,
        transactionStatusId: params.catalogs.transactionStatusId,
        transactionTypeId: params.catalogs.transactionTypeId,
        paymentProviderId: params.catalogs.paymentProviderId,
        idempotencyKey: params.idempotencyKey,
        requestHash: params.requestHash,
        amount: params.amount,
        currency: params.currency,
      },
      include: transactionInclude,
    });
  }

  private mapPersistenceError(cause: unknown): OrderError {
    if (isPrismaException(cause)) {
      throw cause;
    }

    if (
      cause &&
      typeof cause === 'object' &&
      'code' in cause &&
      Object.values(OrderErrorCode).includes(
        (cause as OrderError).code as OrderErrorCode,
      )
    ) {
      return cause as OrderError;
    }

    return orderPersistenceFailed();
  }
}
