import { Inject, Injectable } from '@nestjs/common';
import { err, ok, okAsync, type Result } from 'neverthrow';
import type { CreateProductCommand } from '../commands/create-product.command.js';
import { Product } from '../../domain/entities/product.entity.js';
import {
  productAlreadyExists,
  type ProductError,
} from '../../domain/errors/product.errors.js';
import { buildProductSku } from '../../domain/services/build-product-sku.js';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '../ports/persistence/product.repository.port.js';

@Injectable()
export class CreateProductUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
  ) {}

  async execute(
    command: CreateProductCommand,
  ): Promise<Result<Product, ProductError>> {
    return okAsync(buildProductSku(command.name))
      .andThen((sku) =>
        this.productRepository.existsProductBySku(sku).andThen((exists) =>
          exists ? err(productAlreadyExists()) : ok(sku),
        ),
      )
      .andThen((sku) => this.productRepository.create(command, sku));
  }
}
