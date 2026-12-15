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

const orderStatus = (code: string, id = 1) => ({ id, code, name: code, badgeColor: '#000', createdAt: now, updatedAt: now });
const txStatus = (code: string, id = 1) => ({ id, code, name: code, badgeColor: '#000', createdAt: now, updatedAt: now });
const provider = { id: 1, code: 'FAKE', name: 'Fake', createdAt: now, updatedAt: now };

const prismaOrder = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  uid: 'order-uid',
  number: 'ORD-1',
  customerId: 10,
  orderStatusId: 1,
  subtotal: dec(100_000),
  baseFee: dec(5_000),
  deliveryFee: dec(8_000),
  discount: dec(0),
  tax: dec(0),
  total: dec(113_000),
  currency: 'COP',
  createdAt: now,
  updatedAt: now,
  orderStatus: orderStatus('PENDING'),
  items: [
    {
      id: 1, uid: 'item-1', orderId: 1, productId: 1,
      product: { uid: 'prod-uid' },
      productName: 'Tote', productSku: 'SKU-1', quantity: 2,
      unitPrice: dec(50_000), subtotal: dec(100_000),
      createdAt: now, updatedAt: now,
    },
  ],
  ...overrides,
});

const prismaPayment = (overrides: Record<string, unknown> = {}) => ({
  id: 5,
  uid: '55555555-5555-5555-5555-555555555555',
  orderId: 1,
  amount: dec(113_000),
  currency: 'COP',
  idempotencyKey: 'idem-1',
  requestHash: 'hash-1',
  createdAt: now,
  updatedAt: now,
  ...overrides,
});

const prismaTx = (overrides: Record<string, unknown> = {}) => ({
  id: 20,
  uid: 'tx-uid',
  paymentId: 5,
  transactionStatusId: 1,
  transactionTypeId: 1,
  paymentProviderId: 1,
  providerRef: null,
  installments: 1,
  cardLast4: null,
  cardExpMonth: null,
  cardExpYear: null,
  createdAt: now,
  updatedAt: now,
  transactionStatus: txStatus('PENDING'),
  paymentProvider: provider,
  ...overrides,
});

const withPayment = (txOverrides: Record<string, unknown> = {}, orderOverrides: Record<string, unknown> = {}) => ({
  ...prismaTx(txOverrides),
  payment: {
    ...prismaPayment(),
    order: prismaOrder(orderOverrides),
  },
});

type AnyFn = ReturnType<typeof vi.fn>;

/** Typed view of the in-memory Prisma fake used across this spec. */
type FakeCatalogs = ReturnType<typeof catalogs>;

const catalogs = () => ({
  orderStatus: {
    findUnique: vi.fn(async ({ where }: { where: { code: string } }) => {
      if (where.code === 'PENDING') return { id: 1, code: 'PENDING' };
      if (where.code === 'PAID') return { id: 2, code: 'PAID' };
      if (where.code === 'FAILED') return { id: 3, code: 'FAILED' };
      if (where.code === 'CANCELLED') return { id: 9, code: 'CANCELLED' };
      return null;
    }),
  },
  transactionStatus: {
    findUnique: vi.fn(async ({ where }: { where: { code: string } }) => {
      const map: Record<string, number> = { PENDING: 1, PROCESSING: 2, APPROVED: 3, DECLINED: 4, ERROR: 5, VOIDED: 6 };
      const id = map[where.code];
      return id ? { id, code: where.code } : null;
    }),
  },
  transactionType: { findUnique: vi.fn().mockResolvedValue({ id: 1, code: 'PAYMENT' }) },
  paymentProvider: { findUnique: vi.fn().mockResolvedValue({ id: 1, code: 'FAKE' }) },
});

const makeTxClient = (cat: FakeCatalogs) => ({
  ...cat,
  $queryRaw: vi.fn(),
  customer: { upsert: vi.fn() },
  identificationType: { findUnique: vi.fn().mockResolvedValue({ id: 1, code: 'CC' }) },
  product: { findUnique: vi.fn(), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
  order: {
    create: vi.fn(),
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    findMany: vi.fn().mockResolvedValue([]),
    updateMany: vi.fn().mockResolvedValue({ count: 1 }),
  },
  payment: {
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn().mockResolvedValue({}),
  },
  transaction: {
    create: vi.fn(),
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    findFirst: vi.fn().mockResolvedValue(null),
    findMany: vi.fn().mockResolvedValue([]),
    updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    update: vi.fn().mockResolvedValue({}),
  },
  delivery: { create: vi.fn().mockResolvedValue({ id: 1 }) },
});

const makePrisma = () => {
  const cat = catalogs();
  const txClient = makeTxClient(cat);

  const prisma = {
    ...cat,
    $transaction: vi.fn(async (arg: unknown) => {
      if (typeof arg === 'function') return (arg as (t: unknown) => unknown)(txClient);
      return arg;
    }),
    $queryRaw: txClient.$queryRaw,
    identificationType: txClient.identificationType,
    customer: txClient.customer,
    product: txClient.product,
    order: txClient.order,
    payment: txClient.payment,
    transaction: txClient.transaction,
    delivery: txClient.delivery,
  };

  return { prisma: prisma as never, tx: txClient, cat };
};

const basePersistCommand = () => ({
  idempotencyKey: 'idem-1',
  requestHash: 'hash-1',
  customer: {
    firstName: 'Ana',
    lastName: 'Perez',
    email: 'ana@mail.com',
    phone: '+57 3001234567',
    identificationTypeCode: 'CC',
    identificationNumber: '123',
  },
  subtotal: 100_000,
  baseFee: 5_000,
  deliveryFee: 8_000,
  total: 113_000,
  currency: 'COP',
  items: [
    {
      productId: 1,
      productUid: 'prod-uid',
      productName: 'Tote',
      productSku: 'SKU-1',
      quantity: 2,
      unitPrice: 50_000,
      subtotal: 100_000,
    },
  ],
});

const deliverySnapshot = {
  firstName: 'Ana',
  lastName: 'Perez',
  email: 'ana@mail.com',
  phone: '+57 3001234567',
  identificationTypeCode: 'CC',
  identificationNumber: '123',
  address: 'Calle 1',
  city: 'Bogota',
  state: null,
  zip: null,
  country: 'CO',
};

const setupCreatePendingMocks = (tx: ReturnType<typeof makeTxClient>) => {
  tx.payment.findUnique.mockResolvedValue(null);
  tx.customer.upsert.mockResolvedValue({ id: 10 });
  tx.$queryRaw.mockResolvedValue([
    { id: 1, name: 'Tote', uid: 'prod-uid', stock: 10, reserved_stock: 0, price: dec(50_000) },
  ]);
  tx.order.create.mockResolvedValue(prismaOrder());
  tx.payment.create.mockResolvedValue(prismaPayment());
  tx.transaction.create.mockResolvedValue(prismaTx());
};

describe('PrismaOrderRepository.releaseExpiredReservations', () => {
  it('runs inside a transaction', async () => {
    const { prisma } = makePrisma();
    const repo = new PrismaOrderRepository(prisma, stubConfig);
    const result = await repo.releaseExpiredReservations();
    expect(result.isOk()).toBe(true);
  });

  it('maps thrown domain errors', async () => {
    const { prisma } = makePrisma();
    (prisma as never as { $transaction: AnyFn }).$transaction.mockRejectedValue(
      new Error('db down'),
    );
    const repo = new PrismaOrderRepository(prisma, stubConfig);
    const result = await repo.releaseExpiredReservations();
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('ORDER_PERSISTENCE_FAILED');
  });
});

describe('PrismaOrderRepository.createPending', () => {
  it('creates order + payment + transaction', async () => {
    const { prisma, tx } = makePrisma();
    setupCreatePendingMocks(tx);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.replayed).toBe(false);
      expect(result.value.order.uid).toBe('order-uid');
      expect(result.value.transaction.uid).toBe('tx-uid');
    }
    expect(tx.order.create).toHaveBeenCalledOnce();
  });

  it('replays when idempotency key already exists with same hash (pending tx)', async () => {
    const { prisma, tx } = makePrisma();
    const pendingTx = prismaTx();
    (tx.payment.findUnique as AnyFn).mockResolvedValue({
      ...prismaPayment(),
      order: prismaOrder(),
      transactions: [pendingTx],
    });
    (tx.transaction.findFirst as AnyFn)
      .mockResolvedValueOnce(null) // approved sibling
      .mockResolvedValueOnce(null) // processing sibling
      .mockResolvedValueOnce(withPayment({ id: pendingTx.id })) // pending sibling
      .mockResolvedValueOnce(null); // failed sibling
    (tx.order.findUnique as AnyFn).mockResolvedValue(prismaOrder());
    (tx.transaction.findUniqueOrThrow as AnyFn).mockResolvedValue(withPayment());
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());

    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value.replayed).toBe(true);
    expect(tx.order.create).not.toHaveBeenCalled();
  });

  it('throws IDEMPOTENCY_KEY_REUSED when hash differs', async () => {
    const { prisma, tx } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue({
      ...prismaPayment({ requestHash: 'other-hash' }),
      order: prismaOrder(),
      transactions: [prismaTx()],
    });
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('ORDER_IDEMPOTENCY_KEY_REUSED');
  });

  it('returns null-replay path then creates when transactions list is empty', async () => {
    const { prisma, tx } = makePrisma();
    setupCreatePendingMocks(tx);
    (tx.payment.findUnique as AnyFn)
      .mockResolvedValueOnce({ ...prismaPayment(), order: prismaOrder(), transactions: [] })
      .mockResolvedValue(null);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isOk()).toBe(true);
    expect(tx.order.create).toHaveBeenCalledOnce();
  });

  it('expires idempotency key for VOIDED terminal transactions and recreates', async () => {
    const { prisma, tx } = makePrisma();
    setupCreatePendingMocks(tx);
    (tx.payment.findUnique as AnyFn)
      .mockResolvedValueOnce({
        ...prismaPayment(),
        order: prismaOrder(),
        transactions: [prismaTx({ transactionStatus: txStatus('VOIDED', 6) })],
      })
      .mockResolvedValue(null);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isOk()).toBe(true);
    expect(tx.payment.update).toHaveBeenCalledWith({
      where: { id: 5 },
      data: { idempotencyKey: 'expired:5' },
    });
  });

  it('expires idempotency key for CANCELLED orders and recreates', async () => {
    const { prisma, tx } = makePrisma();
    setupCreatePendingMocks(tx);
    (tx.payment.findUnique as AnyFn)
      .mockResolvedValueOnce({
        ...prismaPayment(),
        order: prismaOrder({ orderStatus: orderStatus('CANCELLED', 9) }),
        transactions: [prismaTx()],
      })
      .mockResolvedValue(null);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value.replayed).toBe(false);
  });

  it('recovers from P2002 idempotency conflict by returning existing', async () => {
    const { prisma, tx } = makePrisma();
    setupCreatePendingMocks(tx);
    (tx.payment.findUnique as AnyFn)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        ...prismaPayment(),
        order: prismaOrder(),
        transactions: [prismaTx()],
      });
    (tx.transaction.findFirst as AnyFn).mockResolvedValue(null);
    (tx.transaction.findUniqueOrThrow as AnyFn).mockResolvedValue(withPayment());
    const conflict = new Prisma.PrismaClientKnownRequestError('dup', {
      code: 'P2002',
      clientVersion: '7',
      meta: { target: ['idempotencyKey'] },
    });
    (tx.payment.create as AnyFn).mockRejectedValue(conflict);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value.replayed).toBe(true);
  });

  it('recovers from P2002 with string target containing idempotency', async () => {
    const { prisma, tx } = makePrisma();
    setupCreatePendingMocks(tx);
    const conflict = new Prisma.PrismaClientKnownRequestError('dup', {
      code: 'P2002',
      clientVersion: '7',
      meta: { target: ['idempotencyKey'] },
    });
    // Simulate the string-target branch by overriding meta after construction.
    Object.defineProperty(conflict, 'meta', {
      value: { target: 'idempotencyKey' },
    });
    (tx.payment.findUnique as AnyFn)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        ...prismaPayment(),
        order: prismaOrder(),
        transactions: [prismaTx()],
      });
    (tx.transaction.findFirst as AnyFn)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(withPayment())
      .mockResolvedValueOnce(null);
    (tx.order.findUnique as AnyFn).mockResolvedValue(prismaOrder());
    (tx.transaction.findUniqueOrThrow as AnyFn).mockResolvedValue(withPayment());
    (tx.payment.create as AnyFn).mockRejectedValue(conflict);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value.replayed).toBe(true);
  });

  it('does not recover from P2002 on other fields', async () => {
    const { prisma, tx } = makePrisma();
    setupCreatePendingMocks(tx);
    const conflict = new Prisma.PrismaClientKnownRequestError('dup', {
      code: 'P2002',
      clientVersion: '7',
      meta: { target: ['email'] },
    });
    (tx.payment.create as AnyFn).mockRejectedValue(conflict);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    // Non-idempotency P2002 is rethrown by mapPersistenceError (PrismaExceptionFilter handles it upstream).
    await expect(repo.createPending(basePersistCommand())).rejects.toBe(conflict);
  });

  it('revalidates products: missing product -> ITEMS_INVALID', async () => {
    const { prisma, tx } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue(null);
    (tx.customer.upsert as AnyFn).mockResolvedValue({ id: 10 });
    (tx.$queryRaw as AnyFn).mockResolvedValue([]);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isErr()).toBe(true);
    if (result.isErr() && result.error.code === 'ORDER_ITEMS_INVALID') {
      expect(result.error.issues[0]?.code).toBe('PRODUCT_NOT_FOUND');
    }
  });

  it('revalidates products: price mismatch -> ITEMS_INVALID', async () => {
    const { prisma, tx } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue(null);
    (tx.customer.upsert as AnyFn).mockResolvedValue({ id: 10 });
    (tx.$queryRaw as AnyFn).mockResolvedValue([
      { id: 1, name: 'Tote', uid: 'prod-uid', stock: 10, reserved_stock: 0, price: dec(60_000) },
    ]);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isErr()).toBe(true);
    if (result.isErr() && result.error.code === 'ORDER_ITEMS_INVALID') {
      expect(result.error.issues.some((i) => i.code === 'PRICE_MISMATCH')).toBe(true);
    }
  });

  it('revalidates products: insufficient stock -> ITEMS_INVALID', async () => {
    const { prisma, tx } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue(null);
    (tx.customer.upsert as AnyFn).mockResolvedValue({ id: 10 });
    (tx.$queryRaw as AnyFn).mockResolvedValue([
      { id: 1, name: 'Tote', uid: 'prod-uid', stock: 1, reserved_stock: 0, price: dec(50_000) },
    ]);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isErr()).toBe(true);
    if (result.isErr() && result.error.code === 'ORDER_ITEMS_INVALID') {
      expect(result.error.issues.some((i) => i.code === 'INSUFFICIENT_STOCK')).toBe(true);
    }
  });

  it('revalidates products: reserve race (count 0) -> ITEMS_INVALID', async () => {
    const { prisma, tx } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue(null);
    (tx.customer.upsert as AnyFn).mockResolvedValue({ id: 10 });
    (tx.$queryRaw as AnyFn).mockResolvedValue([
      { id: 1, name: 'Tote', uid: 'prod-uid', stock: 10, reserved_stock: 0, price: dec(50_000) },
    ]);
    (tx.product.updateMany as AnyFn).mockResolvedValue({ count: 0 });
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isErr()).toBe(true);
    if (result.isErr() && result.error.code === 'ORDER_ITEMS_INVALID') {
      expect(result.error.issues.some((i) => i.code === 'INSUFFICIENT_STOCK')).toBe(true);
    }
  });

  it('skips locking when there are no items', async () => {
    const { prisma, tx } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue(null);
    (tx.customer.upsert as AnyFn).mockResolvedValue({ id: 10 });
    (tx.order.create as AnyFn).mockResolvedValue(prismaOrder({ items: [] }));
    (tx.payment.create as AnyFn).mockResolvedValue(prismaPayment());
    (tx.transaction.create as AnyFn).mockResolvedValue(prismaTx());
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const command = { ...basePersistCommand(), items: [] };
    const result = await repo.createPending(command);
    expect(result.isOk()).toBe(true);
    expect(tx.$queryRaw).not.toHaveBeenCalled();
  });

  it('fails when catalog statuses are missing', async () => {
    const { prisma, tx, cat } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue(null);
    cat.orderStatus.findUnique.mockResolvedValue(null);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('ORDER_STATUS_NOT_FOUND');
  });

  it.each([
    ['transactionStatus', 'TRANSACTION_STATUS_NOT_FOUND'],
    ['transactionType', 'TRANSACTION_TYPE_NOT_FOUND'],
    ['paymentProvider', 'PAYMENT_PROVIDER_NOT_FOUND'],
  ] as const)('fails when %s catalog is missing', async (key, expectedCode) => {
    const { prisma, tx, cat } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue(null);
    (cat[key].findUnique as AnyFn).mockResolvedValue(null);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe(expectedCode);
  });
});

describe('PrismaOrderRepository.findTransactionForPayment', () => {
  it('returns payable triple or null', async () => {
    const { prisma, tx } = makePrisma();
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    (tx.transaction.findUnique as AnyFn).mockResolvedValue(withPayment());
    const found = await repo.findTransactionForPayment('tx-uid');
    expect(found.isOk()).toBe(true);
    if (found.isOk()) expect(found.value?.transaction.uid).toBe('tx-uid');

    (tx.transaction.findUnique as AnyFn).mockResolvedValue(null);
    const missing = await repo.findTransactionForPayment('nope');
    expect(missing.isOk()).toBe(true);
    if (missing.isOk()) expect(missing.value).toBeNull();
  });
});

describe('PrismaOrderRepository.claimPaymentAttempt', () => {
  it('claims PENDING -> PROCESSING', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.findUnique as AnyFn).mockResolvedValue(withPayment());
    (tx.transaction.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    (tx.transaction.findUniqueOrThrow as AnyFn).mockResolvedValue(
      withPayment({ transactionStatus: txStatus('PROCESSING', 2) }),
    );
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.claimPaymentAttempt('tx-uid');
    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value.outcome).toBe('claimed');
  });

  it('throws TRANSACTION_NOT_FOUND for unknown uid', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.findUnique as AnyFn).mockResolvedValue(null);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.claimPaymentAttempt('nope');
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('TRANSACTION_NOT_FOUND');
  });

  it('replays APPROVED transactions', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.findUnique as AnyFn).mockResolvedValue(
      withPayment({ transactionStatus: txStatus('APPROVED', 3) }),
    );
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.claimPaymentAttempt('tx-uid');
    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.outcome).toBe('replayed');
      if (result.value.outcome === 'replayed') expect(result.value.response.replayed).toBe(true);
    }
  });

  it('replays via approved sibling when current is DECLINED', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.findUnique as AnyFn).mockResolvedValue(
      withPayment({ transactionStatus: txStatus('DECLINED', 4) }),
    );
    (tx.transaction.findFirst as AnyFn).mockResolvedValue(
      withPayment({ transactionStatus: txStatus('APPROVED', 3) }),
    );
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.claimPaymentAttempt('tx-uid');
    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value.outcome).toBe('replayed');
  });

  it('creates retry transaction when DECLINED has no approved sibling, then claims it', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.findUnique as AnyFn).mockResolvedValue(
      withPayment({ transactionStatus: txStatus('DECLINED', 4) }),
    );
    (tx.transaction.findFirst as AnyFn)
      .mockResolvedValueOnce(null) // approvedSibling in claim
      .mockResolvedValueOnce(null) // approved in ensurePayable
      .mockResolvedValueOnce(null); // processing in ensurePayable
    // pendingSibling lookup uses findFirst too -> null, then createTransaction
    (tx.transaction.create as AnyFn).mockResolvedValue(prismaTx({ id: 21 }));
    (tx.transaction.findUniqueOrThrow as AnyFn)
      .mockResolvedValueOnce(withPayment({ id: 21 }))
      .mockResolvedValueOnce(withPayment({ id: 21, transactionStatus: txStatus('PROCESSING', 2) }));
    (tx.transaction.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    // reopenFailedOrderForPaymentRetry: order is PENDING (not FAILED) -> early return needs order.findUnique
    (tx.order.findUnique as AnyFn).mockResolvedValue(prismaOrder());
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.claimPaymentAttempt('tx-uid');
    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value.outcome).toBe('claimed');
  });

  it('throws TRANSACTION_NOT_PAYABLE when PROCESSING', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.findUnique as AnyFn).mockResolvedValue(
      withPayment({ transactionStatus: txStatus('PROCESSING', 2) }),
    );
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.claimPaymentAttempt('tx-uid');
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('TRANSACTION_NOT_PAYABLE');
  });

  it('throws TRANSACTION_NOT_PAYABLE for unexpected status (VOIDED)', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.findUnique as AnyFn).mockResolvedValue(
      withPayment({ transactionStatus: txStatus('VOIDED', 6) }),
    );
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.claimPaymentAttempt('tx-uid');
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('TRANSACTION_NOT_PAYABLE');
  });

  it('throws TRANSACTION_NOT_PAYABLE when order is not PENDING', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.findUnique as AnyFn).mockResolvedValue(
      withPayment({}, { orderStatus: orderStatus('PAID', 2) }),
    );
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.claimPaymentAttempt('tx-uid');
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('TRANSACTION_NOT_PAYABLE');
  });

  it('throws TRANSACTION_STATUS_NOT_FOUND when catalog missing', async () => {
    const { prisma, tx, cat } = makePrisma();
    (tx.transaction.findUnique as AnyFn).mockResolvedValue(withPayment());
    cat.transactionStatus.findUnique.mockResolvedValue(null);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.claimPaymentAttempt('tx-uid');
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('TRANSACTION_STATUS_NOT_FOUND');
  });

  it('throws TRANSACTION_NOT_PAYABLE when claim update loses race', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.findUnique as AnyFn).mockResolvedValue(withPayment());
    (tx.transaction.updateMany as AnyFn).mockResolvedValue({ count: 0 });
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.claimPaymentAttempt('tx-uid');
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('TRANSACTION_NOT_PAYABLE');
  });

  it('rolls back to PENDING when claimed order is no longer PENDING', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.findUnique as AnyFn).mockResolvedValue(withPayment());
    (tx.transaction.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    (tx.transaction.findUniqueOrThrow as AnyFn).mockResolvedValue(
      withPayment({ transactionStatus: txStatus('PROCESSING', 2) }, { orderStatus: orderStatus('PAID', 2) }),
    );
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.claimPaymentAttempt('tx-uid');
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('TRANSACTION_NOT_PAYABLE');
    expect((tx.transaction.updateMany as AnyFn)).toHaveBeenCalledTimes(2);
  });
});

describe('PrismaOrderRepository.saveProviderRefWhileProcessing', () => {
  it('updates providerRef for PROCESSING transaction (trimmed)', async () => {
    const { prisma, tx } = makePrisma();
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.saveProviderRefWhileProcessing(20, '  ref-1  ');
    expect(result.isOk()).toBe(true);
    expect((tx.transaction.updateMany as AnyFn)).toHaveBeenCalledWith({
      where: { id: 20, transactionStatusId: 2 },
      data: { providerRef: 'ref-1' },
    });
  });

  it('no-ops on blank ref', async () => {
    const { prisma, tx } = makePrisma();
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.saveProviderRefWhileProcessing(20, '   ');
    expect(result.isOk()).toBe(true);
    expect((tx.transaction.updateMany as AnyFn)).not.toHaveBeenCalled();
  });

  it('throws TRANSACTION_STATUS_NOT_FOUND when PROCESSING missing', async () => {
    const { prisma, cat } = makePrisma();
    cat.transactionStatus.findUnique.mockResolvedValue(null);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.saveProviderRefWhileProcessing(20, 'ref');
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('TRANSACTION_STATUS_NOT_FOUND');
  });
});

describe('PrismaOrderRepository.releasePaymentAttempt', () => {
  it('voids pending siblings, errors processing and creates retry tx', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.findUnique as AnyFn).mockResolvedValue({ id: 20, paymentId: 5 });
    (tx.transaction.create as AnyFn).mockResolvedValue(prismaTx({ id: 21 }));
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.releasePaymentAttempt(20);
    expect(result.isOk()).toBe(true);
    expect((tx.transaction.updateMany as AnyFn)).toHaveBeenCalledWith({
      where: { paymentId: 5, transactionStatusId: 1 },
      data: { transactionStatusId: 6 },
    });
    expect((tx.transaction.updateMany as AnyFn)).toHaveBeenCalledWith({
      where: { id: 20, transactionStatusId: 2 },
      data: { transactionStatusId: 5 },
    });
    expect((tx.transaction.create as AnyFn)).toHaveBeenCalledOnce();
  });

  it('no-ops when transaction is missing', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.findUnique as AnyFn).mockResolvedValue(null);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.releasePaymentAttempt(999);
    expect(result.isOk()).toBe(true);
    expect((tx.transaction.updateMany as AnyFn)).not.toHaveBeenCalled();
  });

  it('throws TRANSACTION_STATUS_NOT_FOUND when catalog incomplete', async () => {
    const { prisma, tx, cat } = makePrisma();
    (tx.transaction.findUnique as AnyFn).mockResolvedValue({ id: 20, paymentId: 5 });
    cat.transactionStatus.findUnique.mockResolvedValue(null);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.releasePaymentAttempt(20);
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('TRANSACTION_STATUS_NOT_FOUND');
  });
});

describe('PrismaOrderRepository.finalizePayment', () => {
  const approvedCommand = () => ({
    transactionId: 20,
    orderId: 1,
    paymentProviderCode: 'FAKE' as never,
    providerRef: 'ref-1',
    transactionStatusCode: 'APPROVED' as never,
    orderStatusCode: 'PAID' as never,
    delivery: deliverySnapshot,
    card: { installments: 1, cardLast4: null, cardExpMonth: null, cardExpYear: null },
  });

  it('finalizes APPROVED + PAID committing stock and delivery', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    (tx.order.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    (tx.order.findUniqueOrThrow as AnyFn).mockResolvedValue({
      ...prismaOrder(),
      items: [{ productId: 1, quantity: 2 }],
    });
    (tx.product.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    (tx.transaction.findUniqueOrThrow as AnyFn).mockResolvedValue(
      withPayment({ transactionStatus: txStatus('APPROVED', 3) }, { orderStatus: orderStatus('PAID', 2) }),
    );
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.finalizePayment(approvedCommand());
    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value.replayed).toBe(false);
    expect(tx.delivery.create).toHaveBeenCalledOnce();
  });

  it('finalizes DECLINED + FAILED releasing reservations', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    (tx.order.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    (tx.order.findUniqueOrThrow as AnyFn).mockResolvedValue({
      ...prismaOrder(),
      items: [{ productId: 1, quantity: 2 }],
    });
    (tx.product.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    (tx.transaction.findUniqueOrThrow as AnyFn).mockResolvedValue(
      withPayment({ transactionStatus: txStatus('DECLINED', 4) }, { orderStatus: orderStatus('FAILED', 3) }),
    );
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.finalizePayment({
      ...approvedCommand(),
      transactionStatusCode: 'DECLINED' as never,
      orderStatusCode: 'FAILED' as never,
      delivery: undefined,
    });
    expect(result.isOk()).toBe(true);
    expect(tx.delivery.create).not.toHaveBeenCalled();
  });

  it('replays when transaction already finalized (count 0)', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.updateMany as AnyFn).mockResolvedValue({ count: 0 });
    (tx.transaction.findUnique as AnyFn).mockResolvedValue(
      withPayment({ transactionStatus: txStatus('APPROVED', 3) }),
    );
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.finalizePayment(approvedCommand());
    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value.replayed).toBe(true);
  });

  it('throws PERSISTENCE_FAILED when count 0 and transaction missing', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.updateMany as AnyFn).mockResolvedValue({ count: 0 });
    (tx.transaction.findUnique as AnyFn).mockResolvedValue(null);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.finalizePayment(approvedCommand());
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('ORDER_PERSISTENCE_FAILED');
  });

  it.each([
    ['transactionStatus', 'TRANSACTION_STATUS_NOT_FOUND'],
    ['orderStatus', 'ORDER_STATUS_NOT_FOUND'],
    ['paymentProvider', 'PAYMENT_PROVIDER_NOT_FOUND'],
  ] as const)('fails when %s catalog missing', async (key, expectedCode) => {
    const { prisma, cat } = makePrisma();
    (cat[key].findUnique as AnyFn).mockResolvedValue(null);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.finalizePayment(approvedCommand());
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe(expectedCode);
  });

  it('throws TRANSACTION_NOT_PAYABLE when order claim loses race', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    (tx.order.updateMany as AnyFn).mockResolvedValue({ count: 0 });
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.finalizePayment(approvedCommand());
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('TRANSACTION_NOT_PAYABLE');
  });

  it('throws PERSISTENCE_FAILED when PAID finalize has no delivery', async () => {
    const { prisma, tx } = makePrisma();
    (tx.transaction.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    (tx.order.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    (tx.order.findUniqueOrThrow as AnyFn).mockResolvedValue({
      ...prismaOrder(),
      items: [],
    });
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.finalizePayment({
      ...approvedCommand(),
      delivery: undefined,
    });
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('ORDER_PERSISTENCE_FAILED');
  });
});

describe('PrismaOrderRepository ensurePayableRetryTransaction branches', () => {
  it('throws NOT_PAYABLE when approved sibling exists during replay build', async () => {
    const { prisma, tx } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue({
      ...prismaPayment(),
      order: prismaOrder(),
      transactions: [prismaTx({ transactionStatus: txStatus('DECLINED', 4) })],
    });
    (tx.transaction.findFirst as AnyFn).mockResolvedValue(withPayment({ transactionStatus: txStatus('APPROVED', 3) }));
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('TRANSACTION_NOT_PAYABLE');
  });

  it('throws NOT_PAYABLE when processing sibling exists during replay build', async () => {
    const { prisma, tx } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue({
      ...prismaPayment(),
      order: prismaOrder(),
      transactions: [prismaTx({ transactionStatus: txStatus('DECLINED', 4) })],
    });
    (tx.transaction.findFirst as AnyFn)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(withPayment({ transactionStatus: txStatus('PROCESSING', 2) }));
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('TRANSACTION_NOT_PAYABLE');
  });

  it('returns existing pending sibling newer than failed sibling (direct client path)', async () => {
    const { prisma, tx } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue({
      ...prismaPayment(),
      order: prismaOrder(),
      transactions: [prismaTx({ transactionStatus: txStatus('DECLINED', 4) })],
    });
    (tx.transaction.findFirst as AnyFn)
      .mockResolvedValueOnce(null) // approved
      .mockResolvedValueOnce(null) // processing
      .mockResolvedValueOnce(withPayment({ id: 30 })) // pending sibling
      .mockResolvedValueOnce({ id: 10 }); // failed sibling older
    (tx.order.findUnique as AnyFn).mockResolvedValue(prismaOrder());
    (tx.transaction.findUniqueOrThrow as AnyFn).mockResolvedValue(withPayment({ id: 30 }));
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value.replayed).toBe(true);
  });

  it('creates new transaction when failed sibling is newer than pending', async () => {
    const { prisma, tx } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue({
      ...prismaPayment(),
      order: prismaOrder(),
      transactions: [prismaTx({ transactionStatus: txStatus('DECLINED', 4) })],
    });
    (tx.transaction.findFirst as AnyFn)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(withPayment({ id: 10 }))
      .mockResolvedValueOnce({ id: 30 });
    (tx.order.findUnique as AnyFn).mockResolvedValue(prismaOrder());
    (tx.transaction.create as AnyFn).mockResolvedValue(prismaTx({ id: 31 }));
    (tx.transaction.findUniqueOrThrow as AnyFn).mockResolvedValue(withPayment({ id: 31 }));
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isOk()).toBe(true);
  });

  it('reopens FAILED order: success path re-reserves stock', async () => {
    const { prisma, tx } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue({
      ...prismaPayment(),
      order: prismaOrder({ orderStatusId: 3 }),
      transactions: [prismaTx({ transactionStatus: txStatus('DECLINED', 4) })],
    });
    (tx.transaction.findFirst as AnyFn)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    (tx.order.findUnique as AnyFn).mockResolvedValue({
      ...prismaOrder({ orderStatusId: 3 }),
      items: [{ productId: 1, quantity: 2, productSku: 'SKU-1', productName: 'Tote' }],
    });
    (tx.order.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    (tx.product.findUnique as AnyFn).mockResolvedValue({
      id: 1, uid: 'prod-uid', name: 'Tote', stock: 10, reservedStock: 0, deletedAt: null,
    });
    (tx.product.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    (tx.transaction.create as AnyFn).mockResolvedValue(prismaTx({ id: 40 }));
    (tx.transaction.findUniqueOrThrow as AnyFn).mockResolvedValue(withPayment({ id: 40 }));
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isOk()).toBe(true);
    expect((tx.order.updateMany as AnyFn)).toHaveBeenCalled();
  });

  it('reopens FAILED order: missing product -> ITEMS_INVALID', async () => {
    const { prisma, tx } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue({
      ...prismaPayment(),
      order: prismaOrder({ orderStatusId: 3 }),
      transactions: [prismaTx({ transactionStatus: txStatus('DECLINED', 4) })],
    });
    (tx.transaction.findFirst as AnyFn)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    (tx.order.findUnique as AnyFn).mockResolvedValue({
      ...prismaOrder({ orderStatusId: 3 }),
      items: [{ productId: 1, quantity: 2, productSku: 'SKU-1', productName: 'Tote' }],
    });
    (tx.order.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    (tx.product.findUnique as AnyFn).mockResolvedValue(null);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isErr()).toBe(true);
    if (result.isErr() && result.error.code === 'ORDER_ITEMS_INVALID') {
      expect(result.error.issues[0]?.code).toBe('PRODUCT_NOT_FOUND');
    }
  });

  it('reopens FAILED order: deleted product -> ITEMS_INVALID', async () => {
    const { prisma, tx } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue({
      ...prismaPayment(),
      order: prismaOrder({ orderStatusId: 3 }),
      transactions: [prismaTx({ transactionStatus: txStatus('DECLINED', 4) })],
    });
    (tx.transaction.findFirst as AnyFn)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    (tx.order.findUnique as AnyFn).mockResolvedValue({
      ...prismaOrder({ orderStatusId: 3 }),
      items: [{ productId: 1, quantity: 2, productSku: 'SKU-1', productName: 'Tote' }],
    });
    (tx.order.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    (tx.product.findUnique as AnyFn).mockResolvedValue({
      id: 1, uid: 'prod-uid', name: 'Tote', stock: 10, reservedStock: 0, deletedAt: now,
    });
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isErr()).toBe(true);
  });

  it('reopens FAILED order: insufficient available -> ITEMS_INVALID', async () => {
    const { prisma, tx } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue({
      ...prismaPayment(),
      order: prismaOrder({ orderStatusId: 3 }),
      transactions: [prismaTx({ transactionStatus: txStatus('DECLINED', 4) })],
    });
    (tx.transaction.findFirst as AnyFn)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    (tx.order.findUnique as AnyFn).mockResolvedValue({
      ...prismaOrder({ orderStatusId: 3 }),
      items: [{ productId: 1, quantity: 5, productSku: 'SKU-1', productName: 'Tote' }],
    });
    (tx.order.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    (tx.product.findUnique as AnyFn).mockResolvedValue({
      id: 1, uid: 'prod-uid', name: 'Tote', stock: 2, reservedStock: 0, deletedAt: null,
    });
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isErr()).toBe(true);
    if (result.isErr() && result.error.code === 'ORDER_ITEMS_INVALID') {
      expect(result.error.issues[0]?.code).toBe('INSUFFICIENT_STOCK');
    }
  });

  it('reopens FAILED order: reserve race count 0 -> ITEMS_INVALID', async () => {
    const { prisma, tx } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue({
      ...prismaPayment(),
      order: prismaOrder({ orderStatusId: 3 }),
      transactions: [prismaTx({ transactionStatus: txStatus('DECLINED', 4) })],
    });
    (tx.transaction.findFirst as AnyFn)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    (tx.order.findUnique as AnyFn).mockResolvedValue({
      ...prismaOrder({ orderStatusId: 3 }),
      items: [{ productId: 1, quantity: 2, productSku: 'SKU-1', productName: 'Tote' }],
    });
    (tx.order.updateMany as AnyFn).mockResolvedValue({ count: 1 });
    (tx.product.findUnique as AnyFn).mockResolvedValue({
      id: 1, uid: 'prod-uid', name: 'Tote', stock: 10, reservedStock: 0, deletedAt: null,
    });
    (tx.product.updateMany as AnyFn).mockResolvedValue({ count: 0 });
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isErr()).toBe(true);
  });

  it('reopen is a no-op when order missing or not FAILED', async () => {
    const { prisma, tx } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue({
      ...prismaPayment(),
      order: prismaOrder(),
      transactions: [prismaTx({ transactionStatus: txStatus('DECLINED', 4) })],
    });
    (tx.transaction.findFirst as AnyFn)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    (tx.order.findUnique as AnyFn).mockResolvedValue(null);
    (tx.transaction.create as AnyFn).mockResolvedValue(prismaTx({ id: 41 }));
    (tx.transaction.findUniqueOrThrow as AnyFn).mockResolvedValue(withPayment({ id: 41 }));
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isOk()).toBe(true);
  });

  it('reopen returns early when reopen update loses race (count 0)', async () => {
    const { prisma, tx } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue({
      ...prismaPayment(),
      order: prismaOrder({ orderStatusId: 3 }),
      transactions: [prismaTx({ transactionStatus: txStatus('DECLINED', 4) })],
    });
    (tx.transaction.findFirst as AnyFn)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    (tx.order.findUnique as AnyFn).mockResolvedValue({
      ...prismaOrder({ orderStatusId: 3 }),
      items: [{ productId: 1, quantity: 2, productSku: 'SKU-1', productName: 'Tote' }],
    });
    (tx.order.updateMany as AnyFn).mockResolvedValue({ count: 0 });
    (tx.transaction.create as AnyFn).mockResolvedValue(prismaTx({ id: 42 }));
    (tx.transaction.findUniqueOrThrow as AnyFn).mockResolvedValue(withPayment({ id: 42 }));
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isOk()).toBe(true);
    expect((tx.product.findUnique as AnyFn)).not.toHaveBeenCalled();
  });

  it('reopen throws ORDER_STATUS_NOT_FOUND when catalog missing', async () => {
    const { prisma, tx, cat } = makePrisma();
    (tx.payment.findUnique as AnyFn).mockResolvedValue({
      ...prismaPayment(),
      order: prismaOrder({ orderStatusId: 3 }),
      transactions: [prismaTx({ transactionStatus: txStatus('DECLINED', 4) })],
    });
    (tx.transaction.findFirst as AnyFn)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    cat.orderStatus.findUnique.mockResolvedValue(null);
    const repo = new PrismaOrderRepository(prisma, stubConfig);

    const result = await repo.createPending(basePersistCommand());
    expect(result.isErr()).toBe(true);
    if (result.isErr()) expect(result.error.code).toBe('ORDER_STATUS_NOT_FOUND');
  });
});
