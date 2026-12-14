import { describe, expect, it } from 'vitest';
import type { Product } from '../../domain/entities/product.entity.js';
import {
  toCreateProductCommand,
  toListProductsCommand,
  toUpdateProductCommand,
} from './product-command.mapper.js';
import { toProductResponse } from './product-response.mapper.js';

const product: Product = {
  id: 1,
  uid: 'u1',
  sku: 'SKU-1',
  name: 'Tote',
  description: 'desc',
  price: 1000,
  stock: 3,
  reservedStock: 10,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-02'),
  deletedAt: null,
  images: [],
};

describe('product command mappers', () => {
  it('maps create dto', () => {
    expect(
      toCreateProductCommand({
        name: 'Tote',
        description: 'd',
        price: 1,
        stock: 2,
        images: ['https://a.b/c.jpg'],
      } as never),
    ).toEqual({
      name: 'Tote',
      description: 'd',
      price: 1,
      stock: 2,
      images: ['https://a.b/c.jpg'],
    });
  });

  it('maps update dto with uid', () => {
    expect(
      toUpdateProductCommand('u9', { name: 'X' } as never),
    ).toEqual({ uid: 'u9', name: 'X', description: undefined, price: undefined, stock: undefined, images: undefined });
  });

  it('maps list dto', () => {
    expect(toListProductsCommand({ page: 2, pageSize: 5 })).toEqual({
      page: 2,
      pageSize: 5,
    });
    expect(toListProductsCommand({} as never)).toEqual({
      page: undefined,
      pageSize: undefined,
    });
  });
});

describe('toProductResponse', () => {
  it('clamps available stock at zero', () => {
    const response = toProductResponse(product);
    expect(response.stock).toBe(0);
    expect(response).toMatchObject({ uid: 'u1', sku: 'SKU-1', price: 1000 });
  });

  it('subtracts reserved stock when positive', () => {
    expect(toProductResponse({ ...product, stock: 10, reservedStock: 3 }).stock).toBe(7);
  });
});
