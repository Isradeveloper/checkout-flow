import { Global, Module } from '@nestjs/common';

import { envVars } from './config.validation.js';
import {
  PAYMENT_CONFIG,
  PaymentGatewayMode,
  resolvePaymentConfig,
} from './payment.config.js';

const paymentConfig = resolvePaymentConfig(envVars);

if (
  paymentConfig.requestedMode === PaymentGatewayMode.WOMPI &&
  paymentConfig.mode !== PaymentGatewayMode.WOMPI
) {
  throw new Error(
    `Payment configuration error: ${paymentConfig.fallbackReason ?? 'Invalid Wompi configuration.'}`,
  );
}

@Global()
@Module({
  providers: [
    {
      provide: PAYMENT_CONFIG,
      useValue: paymentConfig,
    },
  ],
  exports: [PAYMENT_CONFIG],
})
export class PaymentConfigModule {}