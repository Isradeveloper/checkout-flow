import { errAsync, okAsync } from 'neverthrow';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProductRepositoryPort } from '../../../products/application/ports/persistence/product.repository.port.js';
import type { Product } from '../../../products/domain/entities/product.entity.js';
import {
  OrderErrorCode,
  OrderItemIssueCode,
} from '../../domain/errors/index.js';
import { ORDER_BASE_FEE, ORDER_DELIVERY_FEE } from '@checkout-flow/catalog';
import { buildRequestHash } from '../../domain/utils/build-request-hash.js';
import { OrderRepositoryPort } from '../ports/persistence/order.repository.port.js';
import { CreatePendingOrderUseCase } from './create-pending-order.use-case.js';

class FakeProductRepository extends ProductRepositoryPort {
  findAll = vi.fn();
  findByUid = vi.fn();
  findManyByUids = vi.fn();
  existsProductBySku = vi.fn();
  create = vi.fn();
  update = vi.fn();
  delete = vi.fn();
}

class FakeOrderRepository extends OrderRepositoryPort {
  releaseExpiredReservations = vi.fn();
  createPending = vi.fn();
  findTransactionForPayment = vi.fn();
  claimPaymentAttempt = vi.fn();
  releasePaymentAttempt = vi.fn();
  saveProviderRefWhileProcessing = vi.fn();
  finalizePayment = vi.fn();
  findDetailByUid = vi.fn();
  findTransactionDetailByUid = vi.fn();
  findPaid = vi.fn();
}

const productA: Product = {
  id: 1,
  uid: '11111111-1111-1111-1111-111111111111',
  sku: 'SKU-A',
  name: 'Camiseta',
  description: 'Soft tee',
  price: 50_000,
  stock: 5,
  reservedStock: 0,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  deletedAt: null,
  images: [],
};

const productB: Product = {
  id: 2,
  uid: '22222222-2222-2222-2222-222222222222',
  sku: 'SKU-B',
  name: 'Gorra',
  description: 'Cap',
  price: 30_000,
  stock: 2,
  reservedStock: 0,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  deletedAt: null,
  images: [],
};

describe('CreatePendingOrderUseCase', () => {
  let productRepository: FakeProductRepository;
  let orderRepository: FakeOrderRepository;
  let useCase: CreatePendingOrderUseCase;

  const baseCommand = {
    idempotencyKey: 'idem-1',
    customer: {
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana@mail.com',
      phone: '+573001234567',
      identificationTypeCode: 'CC',
      identificationNumber: '1234567890',
    },
    items: [
      {
        productUid: productA.uid,
        quantity: 2,
        expectedUnitPrice: 50_000,
      },
    ],
  };

  beforeEach(() => {
    productRepository = new FakeProductRepository();
    orderRepository = new FakeOrderRepository();
    orderRepository.releaseExpiredReservations.mockReturnValue(okAsync(undefined));
    useCase = new CreatePendingOrderUseCase(
      productRepository,
      orderRepository,
    );
  });

  it('creates a pending order with server-side totals', async () => {
    productRepository.findManyByUids.mockReturnValue(okAsync([productA]));
    orderRepository.createPending.mockReturnValue(
      okAsync({
        order: {
          id: 1,
          uid: 'order-uid',
          number: 'ORD-1',
          customerId: 10,
          orderStatusId: 1,
          subtotal: 100_000,
          baseFee: ORDER_BASE_FEE,
          deliveryFee: ORDER_DELIVERY_FEE,
          discount: 0,
          tax: 0,
          total: 100_000 + ORDER_BASE_FEE + ORDER_DELIVERY_FEE,
          currency: 'COP',
          createdAt: new Date('2026-01-01'),
          updatedAt: new Date('2026-01-01'),
          status: {
            id: 1,
            code: 'PENDING',
            name: 'Pending',
            badgeColor: 'bg-amber-500',
            createdAt: new Date('2026-01-01'),
            updatedAt: new Date('2026-01-01'),
          },
          items: [
            {
              id: 1,
              uid: 'item-uid',
              orderId: 1,
              productId: productA.id,
              productUid: productA.uid,
              productName: productA.name,
              productSku: productA.sku,
              quantity: 2,
              unitPrice: 50_000,
              subtotal: 100_000,
              createdAt: new Date('2026-01-01'),
              updatedAt: new Date('2026-01-01'),
            },
          ],
        },
        payment: {
          id: 1,
          uid: 'pay-uid',
          orderId: 1,
          amount: 100_000 + ORDER_BASE_FEE + ORDER_DELIVERY_FEE,
          currency: 'COP',
          idempotencyKey: 'idem-1',
          requestHash: 'hash-1',
          createdAt: new Date('2026-01-01'),
          updatedAt: new Date('2026-01-01'),
        },
        transaction: {
          id: 1,
          uid: 'tx-uid',
          paymentId: 1,
          transactionStatusId: 1,
          transactionTypeId: 1,
          paymentProviderId: 1,
          providerRef: null,
          installments: 1,
          cardLast4: null,
          cardExpMonth: null,
          cardExpYear: null,
          createdAt: new Date('2026-01-01'),
          updatedAt: new Date('2026-01-01'),
          status: {
            id: 1,
            code: 'PENDING',
            name: 'Pending',
            badgeColor: 'bg-amber-500',
            createdAt: new Date('2026-01-01'),
            updatedAt: new Date('2026-01-01'),
          },
          paymentProvider: {
            id: 1,
            code: 'FAKE',
            name: 'ExternalGateway',
            createdAt: new Date('2026-01-01'),
            updatedAt: new Date('2026-01-01'),
          },
        },
        replayed: false,
      }),
    );

    const result = await useCase.execute(baseCommand);

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.order.status.code).toBe('PENDING');
      expect(result.value.order.total).toBe(
        100_000 + ORDER_BASE_FEE + ORDER_DELIVERY_FEE,
      );
      expect(result.value.transaction.uid).toBe('tx-uid');
    }
    expect(orderRepository.createPending).toHaveBeenCalledWith({
      idempotencyKey: 'idem-1',
      requestHash: buildRequestHash({
        customer: baseCommand.customer,
        items: baseCommand.items.map((item) => ({
          productUid: item.productUid,
          quantity: item.quantity,
          unitPrice: item.expectedUnitPrice,
        })),
      }),
      customer: {
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana@mail.com',
        phone: '+573001234567',
        identificationTypeCode: 'CC',
        identificationNumber: '1234567890',
      },
      subtotal: 100_000,
      baseFee: ORDER_BASE_FEE,
      deliveryFee: ORDER_DELIVERY_FEE,
      total: 100_000 + ORDER_BASE_FEE + ORDER_DELIVERY_FEE,
      currency: 'COP',
      items: [
        {
          productId: productA.id,
          productUid: productA.uid,
          productName: productA.name,
          productSku: productA.sku,
          quantity: 2,
          unitPrice: 50_000,
          subtotal: 100_000,
        },
      ],
    });
  });

  it('normalizes customer email before persist', async () => {
    productRepository.findManyByUids.mockReturnValue(okAsync([productA]));
    orderRepository.createPending.mockReturnValue(
      okAsync({
        order: {
          id: 1,
          uid: 'order-uid',
          number: 'ORD-1',
          customerId: 10,
          orderStatusId: 1,
          subtotal: 100_000,
          baseFee: ORDER_BASE_FEE,
          deliveryFee: ORDER_DELIVERY_FEE,
          discount: 0,
          tax: 0,
          total: 100_000 + ORDER_BASE_FEE + ORDER_DELIVERY_FEE,
          currency: 'COP',
          createdAt: new Date('2026-01-01'),
          updatedAt: new Date('2026-01-01'),
          status: {
            id: 1,
            code: 'PENDING',
            name: 'Pending',
            badgeColor: 'bg-amber-500',
            createdAt: new Date('2026-01-01'),
            updatedAt: new Date('2026-01-01'),
          },
          items: [],
        },
        payment: {
          id: 1,
          uid: 'pay-uid',
          orderId: 1,
          amount: 100_000,
          currency: 'COP',
          idempotencyKey: 'idem-1',
          requestHash: 'hash-1',
          createdAt: new Date('2026-01-01'),
          updatedAt: new Date('2026-01-01'),
        },
        transaction: {
          id: 1,
          uid: 'tx-uid',
          paymentId: 1,
          transactionStatusId: 1,
          transactionTypeId: 1,
          paymentProviderId: 1,
          providerRef: null,
          installments: 1,
          cardLast4: null,
          cardExpMonth: null,
          cardExpYear: null,
          createdAt: new Date('2026-01-01'),
          updatedAt: new Date('2026-01-01'),
          status: {
            id: 1,
            code: 'PENDING',
            name: 'Pending',
            badgeColor: 'bg-amber-500',
            createdAt: new Date('2026-01-01'),
            updatedAt: new Date('2026-01-01'),
          },
          paymentProvider: {
            id: 1,
            code: 'FAKE',
            name: 'ExternalGateway',
            createdAt: new Date('2026-01-01'),
            updatedAt: new Date('2026-01-01'),
          },
        },
        replayed: false,
      }),
    );

    await useCase.execute({
      ...baseCommand,
      customer: {
        ...baseCommand.customer,
        email: '  Ana@Mail.COM  ',
      },
    });

    expect(orderRepository.createPending).toHaveBeenCalledWith(
      expect.objectContaining({
        customer: expect.objectContaining({
          email: 'ana@mail.com',
        }),
      }),
    );
  });

  it('returns PRICE_MISMATCH with current unit price', async () => {
    productRepository.findManyByUids.mockReturnValue(okAsync([productA]));

    const result = await useCase.execute({
      ...baseCommand,
      items: [
        {
          productUid: productA.uid,
          quantity: 1,
          expectedUnitPrice: 45_000,
        },
      ],
    });

    expect(result.isErr()).toBe(true);
    if (result.isErr() && result.error.code === OrderErrorCode.ITEMS_INVALID) {
      expect(result.error.issues).toEqual([
        expect.objectContaining({
          code: OrderItemIssueCode.PRICE_MISMATCH,
          productUid: productA.uid,
          expectedUnitPrice: 45_000,
          currentUnitPrice: 50_000,
        }),
      ]);
      expect(result.error.issues[0]?.message).toContain('Camiseta');
    }
    expect(orderRepository.createPending).not.toHaveBeenCalled();
  });

  it('returns INSUFFICIENT_STOCK with available stock', async () => {
    productRepository.findManyByUids.mockReturnValue(okAsync([productB]));

    const result = await useCase.execute({
      ...baseCommand,
      items: [
        {
          productUid: productB.uid,
          quantity: 5,
          expectedUnitPrice: 30_000,
        },
      ],
    });

    expect(result.isErr()).toBe(true);
    if (result.isErr() && result.error.code === OrderErrorCode.ITEMS_INVALID) {
      expect(result.error.issues).toEqual([
        expect.objectContaining({
          code: OrderItemIssueCode.INSUFFICIENT_STOCK,
          productUid: productB.uid,
          requestedQuantity: 5,
          availableStock: 2,
        }),
      ]);
      expect(result.error.issues[0]?.message).toContain('Only 2 units');
    }
    expect(orderRepository.createPending).not.toHaveBeenCalled();
  });

  it('aggregates stock across duplicate product lines', async () => {
    productRepository.findManyByUids.mockReturnValue(okAsync([productB]));

    const result = await useCase.execute({
      ...baseCommand,
      items: [
        {
          productUid: productB.uid,
          quantity: 2,
          expectedUnitPrice: 30_000,
        },
        {
          productUid: productB.uid,
          quantity: 1,
          expectedUnitPrice: 30_000,
        },
      ],
    });

    expect(result.isErr()).toBe(true);
    if (result.isErr() && result.error.code === OrderErrorCode.ITEMS_INVALID) {
      expect(result.error.issues).toEqual([
        expect.objectContaining({
          code: OrderItemIssueCode.INSUFFICIENT_STOCK,
          productUid: productB.uid,
          requestedQuantity: 3,
          availableStock: 2,
        }),
      ]);
    }
    expect(orderRepository.createPending).not.toHaveBeenCalled();
  });

  it('accumulates price and stock issues without creating an order', async () => {
    productRepository.findManyByUids.mockReturnValue(
      okAsync([productA, productB]),
    );

    const result = await useCase.execute({
      ...baseCommand,
      items: [
        {
          productUid: productA.uid,
          quantity: 1,
          expectedUnitPrice: 40_000,
        },
        {
          productUid: productB.uid,
          quantity: 9,
          expectedUnitPrice: 30_000,
        },
      ],
    });

    expect(result.isErr()).toBe(true);
    if (result.isErr() && result.error.code === OrderErrorCode.ITEMS_INVALID) {
      expect(result.error.issues).toHaveLength(2);
      expect(result.error.issues.map((issue) => issue.code)).toEqual([
        OrderItemIssueCode.PRICE_MISMATCH,
        OrderItemIssueCode.INSUFFICIENT_STOCK,
      ]);
    }
    expect(orderRepository.createPending).not.toHaveBeenCalled();
  });

  it('returns PRODUCT_NOT_FOUND with product name when uid is missing', async () => {
    productRepository.findManyByUids.mockReturnValue(okAsync([]));

    const result = await useCase.execute({
      ...baseCommand,
      items: [
        {
          productUid: productA.uid,
          productName: 'Camiseta',
          quantity: 2,
          expectedUnitPrice: 50_000,
        },
      ],
    });

    expect(result.isErr()).toBe(true);
    if (result.isErr() && result.error.code === OrderErrorCode.ITEMS_INVALID) {
      expect(result.error.issues[0]).toMatchObject({
        code: OrderItemIssueCode.PRODUCT_NOT_FOUND,
        productUid: productA.uid,
        productName: 'Camiseta',
      });
      expect(result.error.issues[0]?.message).toBe(
        'Product Camiseta is no longer available',
      );
    }
    expect(orderRepository.createPending).not.toHaveBeenCalled();
  });

  it('maps product persistence failures', async () => {
    productRepository.findManyByUids.mockReturnValue(
      errAsync(new Error('db down')),
    );

    const result = await useCase.execute(baseCommand);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.code).toBe(OrderErrorCode.PERSISTENCE_FAILED);
    }
    expect(orderRepository.createPending).not.toHaveBeenCalled();
  });
});
