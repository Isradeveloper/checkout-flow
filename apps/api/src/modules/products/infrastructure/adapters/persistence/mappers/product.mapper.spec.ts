import { Prisma } from '#prisma';
import { describe, expect, it } from 'vitest';
import {
  mapPrismaImageToDomain,
  mapPrismaProductToDomain,
} from './product.mapper.js';

const now = new Date('2026-01-01');

describe('product prisma mapper', () => {
  it('maps image', () => {
    expect(
      mapPrismaImageToDomain({
        id: 1,
        uid: 'img-1',
        url: 'https://a/b.jpg',
        productId: 9,
        createdAt: now,
        updatedAt: now,
      } as never),
    ).toEqual({
      id: 1,
      uid: 'img-1',
      url: 'https://a/b.jpg',
      productId: 9,
      createdAt: now,
      updatedAt: now,
    });
  });

  it('maps product with decimal price and images', () => {
    const domain = mapPrismaProductToDomain({
      id: 1,
      uid: 'p1',
      sku: 'SKU',
      name: 'Tote',
      description: 'd',
      price: new Prisma.Decimal('1500.5'),
      stock: 4,
      reservedStock: 1,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      images: [
        { id: 2, uid: 'i2', url: 'u', productId: 1, createdAt: now, updatedAt: now },
      ],
    } as never);

    expect(domain.price).toBe(1500.5);
    expect(domain.images).toHaveLength(1);
    expect(domain.reservedStock).toBe(1);
  });

  it('defaults null price to 0', () => {
    const domain = mapPrismaProductToDomain({
      id: 1,
      uid: 'p1',
      sku: 'SKU',
      name: 'Tote',
      description: 'd',
      price: null,
      stock: 0,
      reservedStock: 0,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      images: [],
    } as never);
    expect(domain.price).toBe(0);
  });
});
