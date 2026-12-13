import { Module } from '@nestjs/common';
import { PRODUCT_REPOSITORY_PORT } from './application/ports/persistence/product.repository.port.js';
import {
  CreateProductUseCase,
  DeleteProductUseCase,
  FindAllProductsUseCase,
  FindProductByUidUseCase,
  UpdateProductUseCase,
} from './application/use-cases/index.js';
import { PrismaProductRepository } from './infrastructure/adapters/persistence/prisma.product.repository.js';
import { ProductController } from './presentation/product.controller.js';

@Module({
  controllers: [ProductController],
  providers: [
    CreateProductUseCase,
    FindAllProductsUseCase,
    FindProductByUidUseCase,
    UpdateProductUseCase,
    DeleteProductUseCase,
    {
      provide: PRODUCT_REPOSITORY_PORT,
      useClass: PrismaProductRepository,
    },
  ],
  exports: [PRODUCT_REPOSITORY_PORT],
})
export class ProductModule {}
