import { Inject, Injectable } from '@nestjs/common';
import type { Result } from 'neverthrow';
import { Product } from '../../domain/entities/product.entity.js';
import type { ProductError } from '../../domain/errors/product.errors.js';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '../ports/persistence/product.repository.port.js';
import type { ListProductsCommand } from '../commands/list-products.command.js';
import type { PaginatedResult } from '../../../common/domain/types/index.js';

@Injectable()
export class FindAllProductsUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
  ) {}

  async execute(
    command: ListProductsCommand,
  ): Promise<Result<PaginatedResult<Product>, ProductError>> {
    return this.productRepository.findAll(command);
  }
}
