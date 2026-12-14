import type { ResultAsync } from 'neverthrow';
import type {
  CreateProductCommand,
  UpdateProductCommand,
} from '../../commands/index.js';
import type { Product } from '../../../domain/entities/product.entity.js';
import type { ProductError } from '../../../domain/errors/product.errors.js';
import type { ListProductsCommand } from '../../commands/list-products.command.js';
import type { PaginatedResult } from '../../../../common/domain/types/pagination.js';

export abstract class ProductRepositoryPort {
  abstract findAll(
    listProductsCommand: ListProductsCommand,
  ): ResultAsync<PaginatedResult<Product>, ProductError>;

  abstract findByUid(uid: string): ResultAsync<Product | null, ProductError>;
  
  abstract findManyByUids(
    uids: string[],
  ): ResultAsync<Product[], ProductError>;
  
  abstract existsProductBySku(sku: string): ResultAsync<boolean, ProductError>;
  
  abstract create(
    command: CreateProductCommand,
    sku: string,
  ): ResultAsync<Product, ProductError>;
  
  abstract update(
    command: UpdateProductCommand,
  ): ResultAsync<Product, ProductError>;
  
  abstract delete(uid: string): ResultAsync<void, ProductError>;
}

export const PRODUCT_REPOSITORY_PORT = 'PRODUCT_REPOSITORY_PORT';
