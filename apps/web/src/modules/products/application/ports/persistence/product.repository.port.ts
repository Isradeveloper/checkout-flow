import type { ResultAsync } from 'neverthrow'
import type { ProductError } from '../../../domain/errors/product.errors'
import type { Product } from '../../../domain/product'

export interface ProductRepositoryPort {
  findAll(): ResultAsync<Product[], ProductError>
  findByUid(uid: string): ResultAsync<Product, ProductError>
}
