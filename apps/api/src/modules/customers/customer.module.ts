import { Module } from '@nestjs/common';
import { CUSTOMER_REPOSITORY_PORT } from './application/ports/persistence/customer.repository.port.js';
import { UpsertCustomerUseCase } from './application/use-cases/index.js';
import { PrismaCustomerRepository } from './infrastructure/adapters/persistence/prisma.customer.repository.js';
import { CustomerController } from './presentation/customer.controller.js';

@Module({
  controllers: [CustomerController],
  providers: [
    UpsertCustomerUseCase,
    {
      provide: CUSTOMER_REPOSITORY_PORT,
      useClass: PrismaCustomerRepository,
    },
  ],
  exports: [UpsertCustomerUseCase, CUSTOMER_REPOSITORY_PORT],
})
export class CustomerModule {}
