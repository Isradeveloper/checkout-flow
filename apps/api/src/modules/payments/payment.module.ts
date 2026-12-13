import { Module } from '@nestjs/common';
import { OrderModule } from '../orders/order.module.js';
import { PAYMENT_GATEWAY_PORT } from './application/ports/payment/payment-gateway.port.js';
import { PayTransactionUseCase } from './application/use-cases/index.js';
import { StubPaymentGateway } from './infrastructure/adapters/payment/stub.payment-gateway.js';
import { TransactionController } from './presentation/transaction.controller.js';

@Module({
  imports: [OrderModule],
  controllers: [TransactionController],
  providers: [
    PayTransactionUseCase,
    {
      provide: PAYMENT_GATEWAY_PORT,
      useClass: StubPaymentGateway,
    },
  ],
  exports: [PAYMENT_GATEWAY_PORT],
})
export class PaymentModule {}
