import {
  OrderStatusCode,
  TransactionStatusCode,
  TransactionTypeCode,
  calculateOrderTotals,
} from '@checkout-flow/catalog';
import { Prisma } from '#prisma';
import { Inject, Injectable } from '@nestjs/common';
import { ResultAsync } from 'neverthrow';
import type {
  DbClient,
  PaginatedResult,
  TransactionClient,
} from '../../../../common/domain/types/index.js';
import {
  buildPaginatedResult,
  normalizePaginationQuery,
} from '../../../../common/domain/types/pagination.js';
import { isPrismaException } from '../../../../common/infrastructure/prisma/is-prisma-exception.js';
import { upsertCustomerByIdentification } from '../../../../customers/infrastructure/adapters/persistence/transactions/upsert-customer-by-identification.js';
import { reserveProductStock } from '../../../../products/infrastructure/adapters/persistence/transactions/stock-reservation.js';
import {
  PAYMENT_CONFIG,
  resolvePaymentProviderCode,
  type PaymentConfig,
} from '../../../../../config/payment.config.js';
import { PrismaService } from '../../../../../prisma/prisma.service.js';
import { commitOrderItemReservations } from './transactions/commit-order-item-reservations.js';
import { createOrderDelivery } from './transactions/create-order-delivery.js';
import { releaseExpiredPendingReservations } from './transactions/release-expired-pending-reservations.js';
import { releaseOrderItemReservations } from './transactions/release-order-item-reservations.js';
import type {
  FinalizePaymentCommand,
  ListPaidOrdersCommand,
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
  mapPrismaCustomerToOrderCustomer,
  mapPrismaDeliveryToDomain,
  mapPrismaOrderToDomain,
  mapPrismaPaymentToDomain,
  mapPrismaPaymentWithTransactionsToDomain,
  mapPrismaTransactionToDomain,
  mapPrismaTransactionWithPaymentToPayable,
  type PrismaCustomerWithIdentificationType,
  type PrismaTransactionWithPayment,
} from './mappers/order.mapper.js';
import type { Order } from '../../../domain/entities/order.entity.js';
import type {
  OrderDetailResponse,
  TransactionDetailResponse,
} from '../../../domain/responses/index.js';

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

const orderDetailInclude = {
  ...orderInclude,
  customer: {
    include: {
      identificationType: true,
    },
  },
  payment: {
    include: {
      transactions: {
        orderBy: { createdAt: 'desc' as const },
        include: {
          transactionStatus: true,
          paymentProvider: true,
        },
      },
    },
  },
  delivery: true,
} as const;

const transactionInclude = {
  transactionStatus: true,
  paymentProvider: true,
  payment: {
    include: {
      order: { include: orderInclude },
    },
  },
} as const;

const paymentWithOrderInclude = {
  order: { include: orderInclude },
  transactions: {
    orderBy: { id: 'desc' as const },
    include: {
      transactionStatus: true,
      paymentProvider: true,
    },
  },
} as const;

/**
 * Explicit budget for the bounded checkout transactions below. The Prisma
 * default (5s) expired against the remote DB (P2028); these transactions do
 * bounded work (locked product rows + a few writes), so 15s is a generous
 * ceiling — tightening the work matters more than raising this further.
 */
const CHECKOUT_TRANSACTION_OPTIONS = { timeout: 15_000 } as const;

@Injectable()
export class PrismaOrderRepository extends OrderRepositoryPort {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(PAYMENT_CONFIG)
    private readonly paymentConfig: PaymentConfig,
  ) {
    super();
  }

  releaseExpiredReservations(): ResultAsync<void, OrderError> {
    return ResultAsync.fromPromise(
      this.prisma.$transaction(
        async (tx) => {
          await releaseExpiredPendingReservations(tx);
        },
        CHECKOUT_TRANSACTION_OPTIONS,
      ),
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

  saveProviderRefWhileProcessing(
    transactionId: number,
    providerRef: string,
  ): ResultAsync<void, OrderError> {
    return ResultAsync.fromPromise(
      this.persistProviderRefWhileProcessing(transactionId, providerRef),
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

  findDetailByUid(
    orderUid: string,
  ): ResultAsync<OrderDetailResponse | null, OrderError> {
    return ResultAsync.fromPromise(
      this.loadOrderDetail(orderUid),
      (cause) => this.mapPersistenceError(cause),
    );
  }

  findTransactionDetailByUid(
    transactionUid: string,
  ): ResultAsync<TransactionDetailResponse | null, OrderError> {
    return ResultAsync.fromPromise(
      this.loadTransactionDetail(transactionUid),
      (cause) => this.mapPersistenceError(cause),
    );
  }

  findPaid(
    command: ListPaidOrdersCommand,
  ): ResultAsync<PaginatedResult<Order>, OrderError> {
    return ResultAsync.fromPromise(
      this.loadPaidOrders(command),
      (cause) => this.mapPersistenceError(cause),
    );
  }

  private async loadOrderDetail(
    orderUid: string,
  ): Promise<OrderDetailResponse | null> {
    const existing = await this.prisma.order.findUnique({
      where: { uid: orderUid },
      include: orderDetailInclude,
    });

    if (!existing) {
      return null;
    }

    return {
      order: mapPrismaOrderToDomain(existing),
      customer: mapPrismaCustomerToOrderCustomer(
        existing.customer as PrismaCustomerWithIdentificationType,
      ),
      payment: existing.payment
        ? mapPrismaPaymentWithTransactionsToDomain(existing.payment)
        : null,
      delivery: existing.delivery
        ? mapPrismaDeliveryToDomain(existing.delivery)
        : null,
    };
  }

  private async loadTransactionDetail(
    transactionUid: string,
  ): Promise<TransactionDetailResponse | null> {
    const existing = await this.prisma.transaction.findUnique({
      where: { uid: transactionUid },
      include: transactionInclude,
    });

    if (!existing) {
      return null;
    }

    const mapped = mapPrismaTransactionWithPaymentToPayable(
      existing as PrismaTransactionWithPayment,
    );

    return {
      order: mapped.order,
      payment: mapped.payment,
      transaction: mapped.transaction,
    };
  }

  private async loadPaidOrders(
    command: ListPaidOrdersCommand,
  ): Promise<PaginatedResult<Order>> {
    const { page, pageSize } = normalizePaginationQuery(command);

    const paidStatus = await this.prisma.orderStatus.findUnique({
      where: { code: OrderStatusCode.PAID },
    });

    if (!paidStatus) {
      throw orderStatusNotFound();
    }

    const where = { orderStatusId: paidStatus.id };

    const [orders, totalItems] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: orderInclude,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.order.count({ where }),
    ]);

    return buildPaginatedResult({
      items: orders.map(mapPrismaOrderToDomain),
      page,
      pageSize,
      totalItems,
    });
  }

  private async loadPayableTransaction(
    transactionUid: string,
  ): Promise<PayableTransaction | null> {
    const existing = await this.prisma.transaction.findUnique({
      where: { uid: transactionUid },
      include: transactionInclude,
    });

    if (!existing) {
      return null;
    }

    return mapPrismaTransactionWithPaymentToPayable(
      existing as PrismaTransactionWithPayment,
    );
  }

  private async persistPaymentClaim(
    transactionUid: string,
  ): Promise<ClaimPaymentAttemptResult> {
    return this.prisma.$transaction(async (tx) => {
      let existing = await tx.transaction.findUnique({
        where: { uid: transactionUid },
        include: transactionInclude,
      });

      if (!existing) {
        throw transactionNotFound();
      }

      const transactionStatusCode = existing.transactionStatus.code;

      if (transactionStatusCode === TransactionStatusCode.APPROVED) {
        return {
          outcome: 'replayed',
          response: {
            order: mapPrismaOrderToDomain(existing.payment.order),
            transaction: mapPrismaTransactionToDomain(existing),
            replayed: true,
          },
        };
      }

      if (
        transactionStatusCode === TransactionStatusCode.DECLINED ||
        transactionStatusCode === TransactionStatusCode.ERROR
      ) {
        const approvedSibling = await tx.transaction.findFirst({
          where: {
            paymentId: existing.paymentId,
            transactionStatus: { code: TransactionStatusCode.APPROVED },
          },
          include: transactionInclude,
        });
        if (approvedSibling) {
          return {
            outcome: 'replayed',
            response: {
              order: mapPrismaOrderToDomain(approvedSibling.payment.order),
              transaction: mapPrismaTransactionToDomain(approvedSibling),
              replayed: true,
            },
          };
        }

        existing = await this.ensurePayableRetryTransaction(
          tx,
          existing.paymentId,
          existing.payment.orderId,
        );
      }

      if (existing.transactionStatus.code === TransactionStatusCode.PROCESSING) {
        throw transactionNotPayable();
      }

      if (existing.transactionStatus.code !== TransactionStatusCode.PENDING) {
        throw transactionNotPayable();
      }

      if (existing.payment.order.orderStatus.code !== OrderStatusCode.PENDING) {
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
        include: transactionInclude,
      });

      if (claimed.payment.order.orderStatus.code !== OrderStatusCode.PENDING) {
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
        payable: mapPrismaTransactionWithPaymentToPayable(
          claimed as PrismaTransactionWithPayment,
        ),
      };
    });
  }

  private async persistProviderRefWhileProcessing(
    transactionId: number,
    providerRef: string,
  ): Promise<void> {
    const trimmedRef = providerRef.trim();
    if (!trimmedRef) {
      return;
    }

    const processingStatus = await this.prisma.transactionStatus.findUnique({
      where: { code: TransactionStatusCode.PROCESSING },
    });

    if (!processingStatus) {
      throw transactionStatusNotFound();
    }

    await this.prisma.transaction.updateMany({
      where: {
        id: transactionId,
        transactionStatusId: processingStatus.id,
      },
      data: {
        providerRef: trimmedRef,
      },
    });
  }

  private async persistPaymentRelease(transactionId: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const current = await tx.transaction.findUnique({
        where: { id: transactionId },
        select: { id: true, paymentId: true },
      });

      if (!current) {
        return;
      }

      const [processingStatus, errorStatus, pendingStatus, voidedStatus] =
        await Promise.all([
          tx.transactionStatus.findUnique({
            where: { code: TransactionStatusCode.PROCESSING },
          }),
          tx.transactionStatus.findUnique({
            where: { code: TransactionStatusCode.ERROR },
          }),
          tx.transactionStatus.findUnique({
            where: { code: TransactionStatusCode.PENDING },
          }),
          tx.transactionStatus.findUnique({
            where: { code: TransactionStatusCode.VOIDED },
          }),
        ]);

      if (
        !processingStatus ||
        !errorStatus ||
        !pendingStatus ||
        !voidedStatus
      ) {
        throw transactionStatusNotFound();
      }

      await tx.transaction.updateMany({
        where: {
          paymentId: current.paymentId,
          transactionStatusId: pendingStatus.id,
        },
        data: {
          transactionStatusId: voidedStatus.id,
        },
      });

      await tx.transaction.updateMany({
        where: {
          id: transactionId,
          transactionStatusId: processingStatus.id,
        },
        data: {
          transactionStatusId: errorStatus.id,
        },
      });

      const catalogs = await this.resolvePendingCatalogs(tx);
      await this.createTransaction(tx, {
        paymentId: current.paymentId,
        catalogs,
      });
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
      paymentProvider,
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
      this.prisma.paymentProvider.findUnique({
        where: { code: command.paymentProviderCode },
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
    if (!paymentProvider) {
      throw paymentProviderNotFound();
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
        paymentProviderId: paymentProvider.id,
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
        include: transactionInclude,
      });

      if (!existing) {
        throw orderPersistenceFailed();
      }

      return {
        order: mapPrismaOrderToDomain(existing.payment.order),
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
      include: transactionInclude,
    });

    return {
      order: mapPrismaOrderToDomain(finalized.payment.order),
      transaction: mapPrismaTransactionToDomain(finalized),
      replayed: false,
    };
  }

  private async persistPending(
    command: PersistPendingOrderCommand,
  ): Promise<CreatePendingOrderResponse> {
    try {
      return await this.prisma.$transaction(
        async (tx) => {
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
          const payment = await this.createPayment(tx, {
            orderId: order.id,
            amount: persistCommand.total,
            currency: persistCommand.currency,
            idempotencyKey: persistCommand.idempotencyKey,
            requestHash: persistCommand.requestHash,
          });
          const transaction = await this.createTransaction(tx, {
            paymentId: payment.id,
            catalogs,
          });

          return {
            order: mapPrismaOrderToDomain(order),
            payment: mapPrismaPaymentToDomain(payment),
            transaction: mapPrismaTransactionToDomain(transaction),
            replayed: false,
          };
        },
        CHECKOUT_TRANSACTION_OPTIONS,
      );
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
    const existingPayment = await client.payment.findUnique({
      where: { idempotencyKey },
      include: paymentWithOrderInclude,
    });

    if (!existingPayment) {
      return null;
    }

    if (existingPayment.requestHash !== requestHash) {
      throw idempotencyKeyReused();
    }

    const transaction = this.pickIdempotentTransaction(
      existingPayment.transactions,
    );
    if (!transaction) {
      return null;
    }

    const isExpiredTerminal =
      transaction.transactionStatus.code === TransactionStatusCode.VOIDED ||
      existingPayment.order.orderStatus.code === OrderStatusCode.CANCELLED;

    if (isExpiredTerminal) {
      await client.payment.update({
        where: { id: existingPayment.id },
        data: { idempotencyKey: `expired:${existingPayment.id}` },
      });
      return null;
    }

    return this.buildReplayedPendingOrder(client, existingPayment);
  }

  private async buildReplayedPendingOrder(
    client: DbClient,
    payment: { id: number; orderId: number },
  ): Promise<CreatePendingOrderResponse> {
    const payable = await this.ensurePayableRetryTransaction(
      client,
      payment.id,
      payment.orderId,
    );

    return {
      order: mapPrismaOrderToDomain(payable.payment.order),
      payment: mapPrismaPaymentToDomain(payable.payment),
      transaction: mapPrismaTransactionToDomain(payable),
      replayed: true,
    };
  }

  private async ensurePayableRetryTransaction(
    client: DbClient,
    paymentId: number,
    orderId: number,
  ): Promise<PrismaTransactionWithPayment> {
    const run = async (tx: DbClient) => {
      const approvedSibling = await tx.transaction.findFirst({
        where: {
          paymentId,
          transactionStatus: { code: TransactionStatusCode.APPROVED },
        },
      });
      if (approvedSibling) {
        throw transactionNotPayable();
      }

      const processingSibling = await tx.transaction.findFirst({
        where: {
          paymentId,
          transactionStatus: { code: TransactionStatusCode.PROCESSING },
        },
      });
      if (processingSibling) {
        throw transactionNotPayable();
      }

      await this.reopenFailedOrderForPaymentRetry(tx, orderId);

      const pendingSibling = await tx.transaction.findFirst({
        where: {
          paymentId,
          transactionStatus: { code: TransactionStatusCode.PENDING },
        },
        include: transactionInclude,
      });

      const failedSibling = await tx.transaction.findFirst({
        where: {
          paymentId,
          transactionStatus: {
            code: {
              in: [TransactionStatusCode.ERROR, TransactionStatusCode.DECLINED],
            },
          },
        },
        orderBy: { id: 'desc' },
        select: { id: true },
      });

      if (
        pendingSibling &&
        (!failedSibling || pendingSibling.id > failedSibling.id)
      ) {
        return tx.transaction.findUniqueOrThrow({
          where: { id: pendingSibling.id },
          include: transactionInclude,
        }) as Promise<PrismaTransactionWithPayment>;
      }

      const catalogs = await this.resolvePendingCatalogs(tx);
      const created = await this.createTransaction(tx, {
        paymentId,
        catalogs,
      });

      return tx.transaction.findUniqueOrThrow({
        where: { id: created.id },
        include: transactionInclude,
      }) as Promise<PrismaTransactionWithPayment>;
    };

    if ('$transaction' in client && typeof client.$transaction === 'function') {
      return client.$transaction((tx) => run(tx));
    }

    return run(client);
  }

  private async reopenFailedOrderForPaymentRetry(
    client: DbClient,
    orderId: number,
  ): Promise<void> {
    const [pendingOrderStatus, failedOrderStatus] = await Promise.all([
      client.orderStatus.findUnique({ where: { code: OrderStatusCode.PENDING } }),
      client.orderStatus.findUnique({ where: { code: OrderStatusCode.FAILED } }),
    ]);

    if (!pendingOrderStatus || !failedOrderStatus) {
      throw orderStatusNotFound();
    }

    const order = await client.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order || order.orderStatusId !== failedOrderStatus.id) {
      return;
    }

    const reopened = await client.order.updateMany({
      where: {
        id: orderId,
        orderStatusId: failedOrderStatus.id,
      },
      data: { orderStatusId: pendingOrderStatus.id },
    });

    if (reopened.count !== 1) {
      return;
    }

    for (const item of order.items) {
      const product = await client.product.findUnique({
        where: { id: item.productId },
      });

      if (!product || product.deletedAt) {
        throw orderItemsInvalid([
          productNotFoundIssue({
            productUid: item.productSku,
            productName: item.productName,
          }),
        ]);
      }

      const availableStock = product.stock - product.reservedStock;
      if (item.quantity > availableStock) {
        throw orderItemsInvalid([
          insufficientStockIssue({
            productUid: product.uid,
            productName: product.name,
            requestedQuantity: item.quantity,
            availableStock,
          }),
        ]);
      }

      const reserved = await reserveProductStock(
        client,
        product.id,
        item.quantity,
        product.stock - item.quantity,
      );

      if (reserved.count !== 1) {
        throw orderItemsInvalid([
          insufficientStockIssue({
            productUid: product.uid,
            productName: product.name,
            requestedQuantity: item.quantity,
            availableStock,
          }),
        ]);
      }
    }
  }

  private pickIdempotentTransaction<
    T extends { transactionStatus: { code: string } },
  >(transactions: T[]): T | null {
    const pending = transactions.find(
      (row) => row.transactionStatus.code === TransactionStatusCode.PENDING,
    );

    return pending ?? transactions[0] ?? null;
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
          where: {
            code: resolvePaymentProviderCode(this.paymentConfig.mode),
          },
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

  private createPayment(
    tx: TransactionClient,
    params: {
      orderId: number;
      amount: number;
      currency: string;
      idempotencyKey: string;
      requestHash: string;
    },
  ) {
    return tx.payment.create({
      data: {
        orderId: params.orderId,
        amount: params.amount,
        currency: params.currency,
        idempotencyKey: params.idempotencyKey,
        requestHash: params.requestHash,
      },
    });
  }

  private createTransaction(
    tx: TransactionClient,
    params: {
      paymentId: number;
      catalogs: PendingOrderCatalogIds;
    },
  ) {
    return tx.transaction.create({
      data: {
        paymentId: params.paymentId,
        transactionStatusId: params.catalogs.transactionStatusId,
        transactionTypeId: params.catalogs.transactionTypeId,
        paymentProviderId: params.catalogs.paymentProviderId,
      },
      include: {
        transactionStatus: true,
        paymentProvider: true,
      },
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
