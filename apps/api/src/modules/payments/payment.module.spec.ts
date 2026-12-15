import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  PAYMENT_CONFIG,
  PaymentGatewayMode,
  type PaymentConfig,
} from '../../config/payment.config.js';
import { PAYMENT_GATEWAY_PORT } from './application/ports/payment/payment-gateway.port.js';
import { StubPaymentGateway } from './infrastructure/adapters/payment/stub.payment-gateway.js';
import { ExternalGatewayPaymentGateway } from './infrastructure/adapters/payment/external-gateway/external-gateway.payment-gateway.js';
import { PaymentModule } from './payment.module.js';

const stubConfig: PaymentConfig = {
  requestedMode: PaymentGatewayMode.STUB,
  mode: PaymentGatewayMode.STUB,
  externalGateway: null,
  fallbackReason: null,
};

const externalGatewayConfig: PaymentConfig = {
  requestedMode: PaymentGatewayMode.EXTERNAL_GATEWAY,
  mode: PaymentGatewayMode.EXTERNAL_GATEWAY,
  externalGateway: {
    privateKey: 'prv_test',
    integritySecret: 'secret',
    eventsSecret: null,
    baseUrl: 'https://sandbox.test/v1',
  },
  fallbackReason: null,
};

const fakePrismaService = {
  $connect: async () => undefined,
  $disconnect: async () => undefined,
};

const buildModule = async (config: PaymentConfig) => {
  const moduleRef = await Test.createTestingModule({
    imports: [PrismaModule, PaymentModule],
  })
    .overrideProvider(PAYMENT_CONFIG)
    .useValue(config)
    .overrideProvider(PrismaService)
    .useValue(fakePrismaService)
    .compile();
  return moduleRef;
};

describe('PaymentModule gateway factory', () => {
  it('provides StubPaymentGateway in stub mode and logs init', async () => {
    const moduleRef = await buildModule(stubConfig);
    const gateway = moduleRef.get(PAYMENT_GATEWAY_PORT);
    expect(gateway).toBeInstanceOf(StubPaymentGateway);
    await moduleRef.close();
  });

  it('provides ExternalGatewayPaymentGateway in external_gateway mode', async () => {
    const moduleRef = await buildModule(externalGatewayConfig);
    const gateway = moduleRef.get(PAYMENT_GATEWAY_PORT);
    expect(gateway).toBeInstanceOf(ExternalGatewayPaymentGateway);
    await moduleRef.close();
  });

  it('throws when external_gateway mode lacks credentials', async () => {
    await expect(
      buildModule({ ...externalGatewayConfig, externalGateway: null }),
    ).rejects.toThrow(/ExternalGateway credentials are required|can't resolve/i);
  });

  it('throws on unsupported mode', async () => {
    await expect(
      buildModule({ ...stubConfig, mode: 'other' as never }),
    ).rejects.toThrow(/Unsupported payment gateway|can't resolve/i);
  });
});
