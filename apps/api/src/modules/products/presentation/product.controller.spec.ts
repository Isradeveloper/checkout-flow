import { okAsync } from 'neverthrow';
import { describe, expect, it, vi } from 'vitest';
import { ProductController } from './product.controller.js';

const product = {
  id: 1,
  uid: '11111111-1111-4111-8111-111111111111',
  sku: 'SKU-1',
  name: 'Tote',
  description: 'desc',
  price: 1000,
  stock: 5,
  reservedStock: 2,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  deletedAt: null,
  images: [],
};

const makeController = () => {
  const createUc = { execute: vi.fn() };
  const findAllUc = { execute: vi.fn() };
  const findByUidUc = { execute: vi.fn() };
  const updateUc = { execute: vi.fn() };
  const deleteUc = { execute: vi.fn() };
  const controller = new ProductController(
    createUc as never,
    findAllUc as never,
    findByUidUc as never,
    updateUc as never,
    deleteUc as never,
  );
  return { controller, createUc, findAllUc, findByUidUc, updateUc, deleteUc };
};

describe('ProductController', () => {
  it('findAll maps items and pagination', async () => {
    const { controller, findAllUc } = makeController();
    findAllUc.execute.mockReturnValue(
      okAsync({
        items: [product],
        pagination: { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 },
      }),
    );

    const result = await controller.findAll({ page: 1, pageSize: 10 } as never);

    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.stock).toBe(3);
    expect(result.pagination.totalItems).toBe(1);
  });

  it('findByUid returns mapped product', async () => {
    const { controller, findByUidUc } = makeController();
    findByUidUc.execute.mockReturnValue(okAsync(product));

    const result = await controller.findByUid(product.uid);
    expect(result.uid).toBe(product.uid);
  });

  it('create delegates with mapped command', async () => {
    const { controller, createUc } = makeController();
    createUc.execute.mockReturnValue(okAsync(product));

    const result = await controller.create({
      name: 'Tote',
      description: 'd',
      price: 1,
      stock: 2,
    } as never);

    expect(createUc.execute).toHaveBeenCalledWith({
      name: 'Tote',
      description: 'd',
      price: 1,
      stock: 2,
      images: undefined,
    });
    expect(result.sku).toBe('SKU-1');
  });

  it('update delegates with uid + dto', async () => {
    const { controller, updateUc } = makeController();
    updateUc.execute.mockReturnValue(okAsync(product));

    await controller.update(product.uid, { name: 'New' } as never);

    expect(updateUc.execute).toHaveBeenCalledWith({
      uid: product.uid,
      name: 'New',
      description: undefined,
      price: undefined,
      stock: undefined,
      images: undefined,
    });
  });

  it('delete unwraps without body', async () => {
    const { controller, deleteUc } = makeController();
    deleteUc.execute.mockReturnValue(okAsync(undefined));

    await expect(controller.delete(product.uid)).resolves.toBeUndefined();
    expect(deleteUc.execute).toHaveBeenCalledWith(product.uid);
  });
});
