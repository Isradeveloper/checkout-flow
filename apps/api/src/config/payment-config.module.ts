import { Global, Module } from '@nestjs/common';

import { envVars } from './config.validation.js';
import {
  PAYMENT_CONFIG,
  PaymentGatewayMode,
  resolvePaymentConfig,
} from './payment.config.js';

const paymentConfig = resolvePaymentConfig(envVars);

if (
  paymentConfig.requestedMode === PaymentGatewayMode.EXTERNAL_GATEWAY &&
  paymentConfig.mode !== PaymentGatewayMode.EXTERNAL_GATEWAY
) {
  throw new Error(
    `Payment configuration error: ${paymentConfig.fallbackReason ?? 'Invalid ExternalGateway configuration.'}`,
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