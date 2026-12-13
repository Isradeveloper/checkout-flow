import type { Product } from '../../domain/entities/product.entity.js';

export const toProductResponse = (product: Product) => ({
  id: product.id,
  uid: product.uid,
  sku: product.sku,
  name: product.name,
  description: product.description,
  price: product.price,
  stock: Math.max(0, product.stock - product.reservedStock),
  createdAt: product.createdAt,
  updatedAt: product.updatedAt,
  deletedAt: product.deletedAt,
  images: product.images,
});
