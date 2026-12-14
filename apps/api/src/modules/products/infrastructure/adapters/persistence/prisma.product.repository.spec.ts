import { Prisma } from '#prisma';
import { describe, expect, it, vi } from 'vitest';
import { PrismaProductRepository } from './prisma.product.repository.js';

const now = new Date('2026-01-01');

const prismaProduct = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  uid: 'p1',
  sku: 'SKU-1',
  name: 'Tote',
  description: 'd',
  price: new Prisma.Decimal('1000'),
  stock: 10,
  reservedStock: 0,
  createdAt: now,
  updatedAt: now,
  deletedAt: null,
  images: [],
  ...overrides,
});

const makePrisma = () => {
  const tx = {
    orderStatus: { findUnique: vi.fn() },
    transactionStatus: { findUnique: vi.fn() },
    order: { findMany: vi.fn().mockResolvedValue([]), updateMany: vi.fn() },
    transaction: { findFirst: vi.fn().mockResolvedValue(null), findMany: vi.fn().mockResolvedValue([]), update: vi.fn() },
    payment: { update: vi.fn() },
  };
  const prisma = {
    $transaction: vi.fn(async (arg: unknown) => {
      if (Array.isArray(arg)) return Promise.all(arg);
      if (typeof arg === 'function') return (arg as (t: unknown) => unknown)(tx);
      return arg;
    }),
    product: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    orderStatus: tx.orderStatus,
    transactionStatus: tx.transactionStatus,
    order: tx.order,
    transaction: tx.transaction,
    payment: tx.payment,
  };
  tx.orderStatus.findUnique.mockResolvedValue({ id: 1 });
  tx.transactionStatus.findUnique.mockResolvedValue({ id: 1 });
  return prisma;
};

describe('PrismaProductRepository', () => {
  it('findAll paginates with transaction array', async () => {
    const prisma = makePrisma();
    prisma.product.findMany.mockResolvedValue([prismaProduct()]);
    prisma.product.count.mockResolvedValue(1);
    const repo = new PrismaProductRepository(prisma as never);

    const result = await repo.findAll({ page: 2, pageSize: 5 });

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.items).toHaveLength(1);
      expect(result.value.pagination).toEqual({
        page: 2,
        pageSize: 5,
        totalItems: 1,
        totalPages: 1,
      });
    }
    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 5, take: 5 }),
    );
  });

  it('findAll applies defaults', async () => {
    const prisma = makePrisma();
    prisma.product.findMany.mockResolvedValue([]);
    prisma.product.count.mockResolvedValue(0);
    const repo = new PrismaProductRepository(prisma as never);

    const result = await repo.findAll({});
    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.pagination.page).toBe(1);
      expect(result.value.pagination.pageSize).toBe(10);
    }
  });

  it('findByUid returns mapped product or null', async () => {
    const prisma = makePrisma();
    prisma.product.findFirst.mockResolvedValue(prismaProduct());
    const repo = new PrismaProductRepository(prisma as never);

    const found = await repo.findByUid('p1');
    expect(found.isOk()).toBe(true);
    if (found.isOk()) expect(found.value?.uid).toBe('p1');

    prisma.product.findFirst.mockResolvedValue(null);
    const missing = await repo.findByUid('nope');
    expect(missing.isOk()).toBe(true);
    if (missing.isOk()) expect(missing.value).toBeNull();
  });

  it('findManyByUids short-circuits empty input', async () => {
    const prisma = makePrisma();
    const repo = new PrismaProductRepository(prisma as never);

    const result = await repo.findManyByUids([]);
    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value).toEqual([]);
    expect(prisma.product.findMany).not.toHaveBeenCalled();
  });

  it('findManyByUids queries products', async () => {
    const prisma = makePrisma();
    prisma.product.findMany.mockResolvedValue([prismaProduct()]);
    const repo = new PrismaProductRepository(prisma as never);

    const result = await repo.findManyByUids(['p1']);
    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value).toHaveLength(1);
  });

  it('existsProductBySku checks presence', async () => {
    const prisma = makePrisma();
    prisma.product.findUnique.mockResolvedValue({ id: 1 });
    const repo = new PrismaProductRepository(prisma as never);

    const yes = await repo.existsProductBySku('SKU-1');
    expect(yes.isOk() && yes.value).toBe(true);

    prisma.product.findUnique.mockResolvedValue(null);
    const no = await repo.existsProductBySku('X');
    expect(no.isOk() && no.value).toBe(false);
  });

  it('create with images builds nested create', async () => {
    const prisma = makePrisma();
    prisma.product.create.mockResolvedValue(prismaProduct());
    const repo = new PrismaProductRepository(prisma as never);

    const result = await repo.create(
      { name: 'Tote', description: 'd', price: 1000, stock: 1, images: ['https://a/b.jpg'] },
      'SKU-1',
    );

    expect(result.isOk()).toBe(true);
    expect(prisma.product.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          sku: 'SKU-1',
          images: { create: [{ url: 'https://a/b.jpg' }] },
        }),
      }),
    );
  });

  it('create without images omits nested create', async () => {
    const prisma = makePrisma();
    prisma.product.create.mockResolvedValue(prismaProduct());
    const repo = new PrismaProductRepository(prisma as never);

    await repo.create(
      { name: 'Tote', description: 'd', price: 1000, stock: 1 },
      'SKU-1',
    );

    expect(prisma.product.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ images: undefined }),
      }),
    );
  });

  it('update with images replaces them', async () => {
    const prisma = makePrisma();
    prisma.product.update.mockResolvedValue(prismaProduct());
    const repo = new PrismaProductRepository(prisma as never);

    const result = await repo.update({ uid: 'p1', name: 'New', images: ['https://a/b.jpg'] });

    expect(result.isOk()).toBe(true);
    expect(prisma.product.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { uid: 'p1' },
        data: expect.objectContaining({
          images: { deleteMany: {}, create: [{ url: 'https://a/b.jpg' }] },
        }),
      }),
    );
  });

  it('update without images keeps existing images', async () => {
    const prisma = makePrisma();
    prisma.product.update.mockResolvedValue(prismaProduct());
    const repo = new PrismaProductRepository(prisma as never);

    await repo.update({ uid: 'p1', name: 'New' });

    expect(prisma.product.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.not.objectContaining({ images: expect.anything() }),
      }),
    );
  });

  it('delete soft-deletes', async () => {
    const prisma = makePrisma();
    prisma.product.update.mockResolvedValue(prismaProduct({ deletedAt: now }));
    const repo = new PrismaProductRepository(prisma as never);

    const result = await repo.delete('p1');
    expect(result.isOk()).toBe(true);
    expect(prisma.product.update).toHaveBeenCalledWith({
      where: { uid: 'p1' },
      data: { deletedAt: expect.any(Date) },
    });
  });
});
