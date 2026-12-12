import { Inject, Injectable } from '@nestjs/common';
import type { Result } from 'neverthrow';
import { Product } from '../../domain/entities/product.entity.js';
import type { ProductError } from '../../domain/errors/product.errors.js';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '../ports/persistence/product.repository.port.js';

@Injectable()
export class FindAllProductsUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
  ) {}

  async execute(): Promise<Result<Product[], ProductError>> {
    return this.productRepository.findAll();
  }
}
