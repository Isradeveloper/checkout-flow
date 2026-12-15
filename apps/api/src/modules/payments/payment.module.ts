
import {
  Inject,
  Injectable,
  Logger,
  Module,
  type OnModuleInit,
} from '@nestjs/common';

import { PaymentConfigModule } from '../../config/payment-config.module.js';

import {
  PAYMENT_CONFIG,
  PaymentGatewayMode,
  type PaymentConfig,
} from '../../config/payment.config.js';

import { OrderModule } from '../orders/order.module.js';

import { PAYMENT_GATEWAY_PORT } from './application/ports/payment/payment-gateway.port.js';
import {
  FindTransactionDetailByUidUseCase,
  PayTransactionUseCase,
} from './application/use-cases/index.js';

import { StubPaymentGateway } from './infrastructure/adapters/payment/stub.payment-gateway.js';
import { ExternalGatewayPaymentGateway } from './infrastructure/adapters/payment/external-gateway/external-gateway.payment-gateway.js';

import { TransactionController } from './presentation/transaction.controller.js';

const paymentGatewayProvider = {
  provide: PAYMENT_GATEWAY_PORT,
  inject: [PAYMENT_CONFIG],
  useFactory: (config: PaymentConfig) => {
    switch (config.mode) {
      case PaymentGatewayMode.EXTERNAL_GATEWAY:
        if (!config.externalGateway) {
          throw new Error('ExternalGateway credentials are required.');
        }
        return new ExternalGatewayPaymentGateway(config.externalGateway);

      case PaymentGatewayMode.STUB:
        return new StubPaymentGateway();

      default: {
        const exhaustiveCheck: never = config.mode;
        throw new Error(
          `Unsupported payment gateway: ${exhaustiveCheck}`,
        );
      }
    }
  },
};

@Injectable()
class PaymentGatewayModeLogger implements OnModuleInit {
  constructor(
    @Inject(PAYMENT_CONFIG)
    private readonly config: PaymentConfig,
  ) {}

  onModuleInit(): void {
    Logger.log(
      `Payment gateway initialized: ${this.config.mode}`, 'PaymentModule',
    );
  }
}

@Module({
  imports: [PaymentConfigModule, OrderModule],
  controllers: [TransactionController],
  providers: [
    paymentGatewayProvider,
    PayTransactionUseCase,
    FindTransactionDetailByUidUseCase,
    PaymentGatewayModeLogger,
  ],
  exports: [PAYMENT_GATEWAY_PORT],
})
export class PaymentModule {}
