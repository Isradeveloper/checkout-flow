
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
import { PayTransactionUseCase } from './application/use-cases/index.js';

import { StubPaymentGateway } from './infrastructure/adapters/payment/stub.payment-gateway.js';
import { WompiPaymentGateway } from './infrastructure/adapters/payment/wompi/wompi.payment-gateway.js';

import { TransactionController } from './presentation/transaction.controller.js';

const paymentGatewayProvider = {
  provide: PAYMENT_GATEWAY_PORT,
  inject: [PAYMENT_CONFIG],
  useFactory: (config: PaymentConfig) => {
    switch (config.mode) {
      case PaymentGatewayMode.WOMPI:
        if (!config.wompi) {
          throw new Error('Wompi credentials are required.');
        }
        return new WompiPaymentGateway(config.wompi);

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
    PaymentGatewayModeLogger,
  ],
  exports: [PAYMENT_GATEWAY_PORT],
})
export class PaymentModule {}
