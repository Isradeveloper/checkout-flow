import type { ResultAsync } from 'neverthrow'
import type { ProductError } from '../../domain/errors/product.errors'
import type { Product } from '../../domain/product'
import type { ProductRepositoryPort } from '../ports/persistence/product.repository.port'

export class GetProductsUseCase {
  constructor(private readonly productRepository: ProductRepositoryPort) {}

  execute(page = 1, pageSize = 10): ResultAsync<{ items: Product[]; total: number }, ProductError> {
    return this.productRepository.findAll(page, pageSize)
  }
}
