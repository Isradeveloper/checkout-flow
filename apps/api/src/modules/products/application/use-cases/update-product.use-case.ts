import { Inject, Injectable } from '@nestjs/common';
import type { Result } from 'neverthrow';
import type { UpdateProductCommand } from '../commands/update-product.command.js';
import { Product } from '../../domain/entities/product.entity.js';
import type { ProductError } from '../../domain/errors/product.errors.js';
import { requireProductByUid } from '../helpers/require-product-by-uid.js';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '../ports/persistence/product.repository.port.js';

@Injectable()
export class UpdateProductUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
  ) {}

  async execute(
    command: UpdateProductCommand,
  ): Promise<Result<Product, ProductError>> {
    return requireProductByUid(this.productRepository, command.uid).andThen(
      () => this.productRepository.update(command),
    );
  }
}
