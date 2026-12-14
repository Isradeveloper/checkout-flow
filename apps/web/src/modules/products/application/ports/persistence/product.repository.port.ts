import type { ResultAsync } from 'neverthrow'
import type { ProductError } from '../../../domain/errors/product.errors'
import type { Product } from '../../../domain/product'

export interface ProductRepositoryPort {
  findAll(page?: number, pageSize?: number): ResultAsync<{ items: Product[]; total: number }, ProductError>
  findByUid(uid: string): ResultAsync<Product, ProductError>
}
