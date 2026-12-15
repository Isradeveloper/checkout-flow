import { Prisma } from '#prisma';
import { describe, expect, it, vi } from 'vitest';
import { PaymentGatewayMode, type PaymentConfig } from '../../../../../config/payment.config.js';
import { PrismaOrderRepository } from './prisma.order.repository.js';

const now = new Date('2026-01-01');
const dec = (v: number | string) => new Prisma.Decimal(v);

const stubConfig: PaymentConfig = {
  requestedMode: PaymentGatewayMode.STUB,
  mode: PaymentGatewayMode.STUB,
  externalGateway: null,
  fallbackReason: null,
};

type AnyFn = ReturnType<typeof vi.fn>;

const orderStatus = (code: string, id = 1) => ({ id, code, name: code, badgeColor: '#000', createdAt: now, updatedAt: now });
const txStatus = (code: string, id = 1) => ({ id, code, name: code, badgeColor: '#000', createdAt: now, updatedAt: now });
const provider = { id: 1, code: 'FAKE', name: 'Fake', createdAt: now, updatedAt: now };

const prismaDelivery = (overrides: Record<string, unknown> = {}) => ({
  id: 7,
  uid: 'del-uid',
  orderId: 1,
  firstName: 'Ana',
  lastName: 'Perez',
  email: 'ana@mail.com',
  phone: '+573001234567',
  identificationTypeCode: 'CC',
  identificationNumber: '123',
  address: 'Calle 1',
  city: 'Bogota',
  state: 'Cundinamarca',
  zip: '110111',
  country: 'CO',
  createdAt: now,
  updatedAt: now,
  ...overrides,
});

const prismaOrderWithDetail = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  uid: 'order-uid',
  number: 'ORD-1',
  customerId: 10,
  orderStatusId: 2,
  subtotal: dec(100_000),
  baseFee: dec(5_000),
  deliveryFee: dec(8_000),
  discount: dec(0),
  tax: dec(0),
  total: dec(113_000),
  currency: 'COP',
  createdAt: now,
  updatedAt: now,
  orderStatus: orderStatus('PAID', 2),
  customer: {
    id: 10,
    uid: 'cust-uid',
    firstName: 'Ana',
    lastName: 'Perez',
    email: 'ana@mail.com',
    phone: '+573001234567',
    identificationTypeId: 1,
    identificationType: { id: 1, code: 'CC', name: 'Citizenship card', createdAt: now, updatedAt: now },
    identificationNumber: '123',
    createdAt: now,
    updatedAt: now,
  },
  items: [
    {
      id: 1, uid: 'item-1', orderId: 1, productId: 1,
      product: { uid: 'prod-uid' },
      productName: 'Tote', productSku: 'SKU-1', quantity: 2,
      unitPrice: dec(50_000), subtotal: dec(100_000),
      createdAt: now, updatedAt: now,
    },
  ],
  payment: {
    id: 5,
    uid: 'pay-uid',
    orderId: 1,
    amount: dec(113_000),
    currency: 'COP',
    idempotencyKey: 'idem-1',
    requestHash: 'hash-1',
    createdAt: now,
    updatedAt: now,
    transactions: [
      {
        id: 20,
        uid: 'tx-uid',
        paymentId: 5,
        transactionStatusId: 3,
        transactionTypeId: 1,
        paymentProviderId: 1,
        providerRef: 'ref-1',
        installments: 1,
        cardLast4: '4242',
        cardExpMonth: 12,
        cardExpYear: 2030,
        createdAt: now,
        updatedAt: now,
        transactionStatus: txStatus('APPROVED', 3),
        paymentProvider: provider,
      },
    ],
  },
  delivery: prismaDelivery(),
  ...overrides,
});

const prismaTxWithPayment = (overrides: Record<string, unknown> = {}) => ({
  id: 20,
  uid: 'tx-uid',
  paymentId: 5,
  transactionStatusId: 3,
  transactionTypeId: 1,
  paymentProviderId: 1,
  providerRef: 'ref-1',
  installments: 1,
  cardLast4: '4242',
  cardExpMonth: 12,
  cardExpYear: 2030,
  createdAt: now,
  updatedAt: now,
  transactionStatus: txStatus('APPROVED', 3),
  paymentProvider: provider,
  payment: {
    id: 5,
    uid: 'pay-uid',
    orderId: 1,
    amount: dec(113_000),
    currency: 'COP',
    idempotencyKey: 'idem-1',
    requestHash: 'hash-1',
    createdAt: now,
    updatedAt: now,
    order: {
      id: 1,
      uid: 'order-uid',
      number: 'ORD-1',
      customerId: 10,
      orderStatusId: 2,
      subtotal: dec(100_000),
      baseFee: dec(5_000),
      deliveryFee: dec(8_000),
      discount: dec(0),
      tax: dec(0),
      total: dec(113_000),
      currency: 'COP',
      createdAt: now,
      updatedAt: now,
      orderStatus: orderStatus('PAID', 2),
      items: [
        {
          id: 1, uid: 'item-1', orderId: 1, productId: 1,
          product: { uid: 'prod-uid' },
          productName: 'Tote', productSku: 'SKU-1', quantity: 2,
          unitPrice: dec(50_000), subtotal: dec(100_000),
          createdAt: now, updatedAt: now,
        },
      ],
    },
  },
  ...overrides,
});

const makePrisma = () => ({
  orderStatus: { findUnique: vi.fn() },
  order: { findUnique: vi.fn(), findMany: vi.fn(), count: vi.fn() },
  transaction: { findUnique: vi.fn() },
  $transaction: vi.fn(async (queries: unknown[]) => Promise.all(queries as Promise<unknown>[])),
});

describe('PrismaOrderRepository.findDetailByUid', () => {
  it('returns full detail with payment, transactions and delivery', async () => {
    const prisma = makePrisma();
    (prisma.order.findUnique as AnyFn).mockResolvedValue(prismaOrderWithDetail());
    const repo = new PrismaOrderRepository(prisma as never, stubConfig);

    const result = await repo.findDetailByUid('order-uid');

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value?.order.uid).toBe('order-uid');
      expect(result.value?.order.status.code).toBe('PAID');
      expect(result.value?.payment?.uid).toBe('pay-uid');
      expect(result.value?.payment?.transactions).toHaveLength(1);
      expect(result.value?.payment?.transactions?.[0]?.status.code).toBe('APPROVED');
      expect(result.value?.delivery?.city).toBe('Bogota');
      expect(result.value?.customer.uid).toBe('cust-uid');
      expect(result.value?.customer.identificationTypeCode).toBe('CC');
    }
  });

  it('returns null when order does not exist', async () => {
    const prisma = makePrisma();
    (prisma.order.findUnique as AnyFn).mockResolvedValue(null);
    const repo = new PrismaOrderRepository(prisma as never, stubConfig);

    const result = await repo.findDetailByUid('missing');

    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value).toBeNull();
  });

  it('returns null payment/delivery when absent', async () => {
    const prisma = makePrisma();
    (prisma.order.findUnique as AnyFn).mockResolvedValue(
      prismaOrderWithDetail({ payment: null, delivery: null }),
    );
    const repo = new PrismaOrderRepository(prisma as never, stubConfig);

    const result = await repo.findDetailByUid('order-uid');

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value?.payment).toBeNull();
      expect(result.value?.delivery).toBeNull();
    }
  });

  it('maps failures to ORDER_PERSISTENCE_FAILED', async () => {
    const prisma = makePrisma();
    (prisma.order.findUnique as AnyFn).mockRejectedValue(new Error('db down'));
    const repo = new PrismaOrderRepository(prisma as never, stubConfig);

    const result = await repo.findDetailByUid('order-uid');

    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('ORDER_PERSISTENCE_FAILED');
  });
});

describe('PrismaOrderRepository.findTransactionDetailByUid', () => {
  it('returns transaction detail triple', async () => {
    const prisma = makePrisma();
    (prisma.transaction.findUnique as AnyFn).mockResolvedValue(prismaTxWithPayment());
    const repo = new PrismaOrderRepository(prisma as never, stubConfig);

    const result = await repo.findTransactionDetailByUid('tx-uid');

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value?.transaction.uid).toBe('tx-uid');
      expect(result.value?.transaction.status.code).toBe('APPROVED');
      expect(result.value?.order.uid).toBe('order-uid');
      expect(result.value?.payment.uid).toBe('pay-uid');
    }
  });

  it('returns null when transaction does not exist', async () => {
    const prisma = makePrisma();
    (prisma.transaction.findUnique as AnyFn).mockResolvedValue(null);
    const repo = new PrismaOrderRepository(prisma as never, stubConfig);

    const result = await repo.findTransactionDetailByUid('missing');

    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value).toBeNull();
  });
});

describe('PrismaOrderRepository.findPaid', () => {
  it('returns paginated PAID orders newest first', async () => {
    const prisma = makePrisma();
    (prisma.orderStatus.findUnique as AnyFn).mockResolvedValue({ id: 2, code: 'PAID' });
    (prisma.order.findMany as AnyFn).mockResolvedValue([
      prismaOrderWithDetail(),
      prismaOrderWithDetail({ id: 2, uid: 'order-2', number: 'ORD-2' }),
    ]);
    (prisma.order.count as AnyFn).mockResolvedValue(42);
    const repo = new PrismaOrderRepository(prisma as never, stubConfig);

    const result = await repo.findPaid({ page: 1, pageSize: 10 });

    expect(prisma.orderStatus.findUnique).toHaveBeenCalledWith({
      where: { code: 'PAID' },
    });
    expect(prisma.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { orderStatusId: 2 },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 10,
      }),
    );
    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.items).toHaveLength(2);
      expect(result.value.items[0]?.status.code).toBe('PAID');
      expect(result.value.pagination).toEqual({
        page: 1,
        pageSize: 10,
        totalItems: 42,
        totalPages: 5,
      });
    }
  });

  it('applies pagination offset and defaults', async () => {
    const prisma = makePrisma();
    (prisma.orderStatus.findUnique as AnyFn).mockResolvedValue({ id: 2, code: 'PAID' });
    (prisma.order.findMany as AnyFn).mockResolvedValue([]);
    (prisma.order.count as AnyFn).mockResolvedValue(0);
    const repo = new PrismaOrderRepository(prisma as never, stubConfig);

    const result = await repo.findPaid({ page: 3, pageSize: 5 });

    expect(prisma.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 10, take: 5 }),
    );
    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value.pagination.totalPages).toBe(0);
  });

  it('fails when PAID status is not seeded', async () => {
    const prisma = makePrisma();
    (prisma.orderStatus.findUnique as AnyFn).mockResolvedValue(null);
    const repo = new PrismaOrderRepository(prisma as never, stubConfig);

    const result = await repo.findPaid({});

    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('ORDER_STATUS_NOT_FOUND');
  });

  it('maps failures to ORDER_PERSISTENCE_FAILED', async () => {
    const prisma = makePrisma();
    (prisma.orderStatus.findUnique as AnyFn).mockRejectedValue(new Error('db down'));
    const repo = new PrismaOrderRepository(prisma as never, stubConfig);

    const result = await repo.findPaid({});

    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('ORDER_PERSISTENCE_FAILED');
  });
});
