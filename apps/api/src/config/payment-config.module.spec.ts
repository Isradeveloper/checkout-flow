import { describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import {
  PAYMENT_CONFIG,
  PaymentGatewayMode,
  type PaymentConfig,
} from './payment.config.js';
import { PaymentConfigModule } from './payment-config.module.js';

describe('PaymentConfigModule', () => {
  it('provides PAYMENT_CONFIG resolvable from the module', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PaymentConfigModule],
    }).compile();

    const config = moduleRef.get<PaymentConfig>(PAYMENT_CONFIG);

    expect(config).toBeDefined();
    expect(Object.values(PaymentGatewayMode)).toContain(config.mode);
    await moduleRef.close();
  });
});
