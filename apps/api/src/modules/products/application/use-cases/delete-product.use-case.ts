import { Inject, Injectable } from '@nestjs/common';
import type { Result } from 'neverthrow';
import type { ProductError } from '../../domain/errors/product.errors.js';
import { requireProductByUid } from '../helpers/require-product-by-uid.js';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '../ports/persistence/product.repository.port.js';

@Injectable()
export class DeleteProductUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
  ) {}

  async execute(uid: string): Promise<Result<void, ProductError>> {
    return requireProductByUid(this.productRepository, uid).andThen(() =>
      this.productRepository.delete(uid),
    );
  }
}
