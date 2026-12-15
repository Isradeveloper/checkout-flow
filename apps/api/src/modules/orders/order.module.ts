import { Module } from '@nestjs/common';
import { PaymentConfigModule } from '../../config/payment-config.module.js';
import { ProductModule } from '../products/product.module.js';
import { ORDER_REPOSITORY_PORT } from './application/ports/persistence/order.repository.port.js';
import {
  CreatePendingOrderUseCase,
  FindOrderDetailByUidUseCase,
  FindPaidOrdersUseCase,
} from './application/use-cases/index.js';
import { PrismaOrderRepository } from './infrastructure/adapters/persistence/prisma.order.repository.js';
import { OrderController } from './presentation/order.controller.js';

@Module({
  imports: [PaymentConfigModule, ProductModule],
  controllers: [OrderController],
  providers: [
    CreatePendingOrderUseCase,
    FindOrderDetailByUidUseCase,
    FindPaidOrdersUseCase,
    {
      provide: ORDER_REPOSITORY_PORT,
      useClass: PrismaOrderRepository,
    },
  ],
  exports: [ORDER_REPOSITORY_PORT],
})
export class OrderModule {}
