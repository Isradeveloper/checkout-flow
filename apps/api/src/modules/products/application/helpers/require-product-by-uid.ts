import { err, ok, type ResultAsync } from 'neverthrow';
import type { Product } from '../../domain/entities/product.entity.js';
import {
  productNotFound,
  type ProductError,
} from '../../domain/errors/product.errors.js';
import type { ProductRepositoryPort } from '../ports/persistence/product.repository.port.js';

export const requireProductByUid = (
  productRepository: ProductRepositoryPort,
  uid: string,
): ResultAsync<Product, ProductError> =>
  productRepository
    .findByUid(uid)
    .andThen((product) =>
      product ? ok(product) : err(productNotFound()),
    );
