import { describe, expect, it } from 'vitest';

import { PaymentProviderCode } from '@checkout-flow/catalog';
import {
  PaymentGatewayMode,
  resolvePaymentConfig,
  resolvePaymentProviderCode,
  type PaymentEnvInput,
} from './payment.config.js';

const EXTERNAL_GATEWAY_ENV: PaymentEnvInput = {
  PAYMENT_GATEWAY: PaymentGatewayMode.EXTERNAL_GATEWAY,
  EXTERNAL_GATEWAY_PRIVATE_KEY: 'prv_stagtest_abc',
  EXTERNAL_GATEWAY_INTEGRITY_SECRET: 'stagtest_integrity_xyz',
  EXTERNAL_GATEWAY_EVENTS_SECRET: 'stagtest_events_123',
  EXTERNAL_GATEWAY_BASE_URL: 'https://test.com',
};

describe('resolvePaymentConfig', () => {
  describe('STUB gateway', () => {
    it('uses stub when explicitly requested', () => {
      const config = resolvePaymentConfig({
        ...EXTERNAL_GATEWAY_ENV,
        PAYMENT_GATEWAY: PaymentGatewayMode.STUB,
      });

      expect(config).toEqual({
        requestedMode: PaymentGatewayMode.STUB,
        mode: PaymentGatewayMode.STUB,
        externalGateway: null,
        fallbackReason: null,
      });
    });
  });

  describe('EXTERNAL_GATEWAY gateway', () => {
    it('uses external_gateway when all required credentials are configured', () => {
      const config = resolvePaymentConfig(EXTERNAL_GATEWAY_ENV);

      expect(config).toEqual({
        requestedMode: PaymentGatewayMode.EXTERNAL_GATEWAY,
        mode: PaymentGatewayMode.EXTERNAL_GATEWAY,
        externalGateway: {
          privateKey: 'prv_stagtest_abc',
          integritySecret: 'stagtest_integrity_xyz',
          eventsSecret: 'stagtest_events_123',
          baseUrl: 'https://test.com',
        },
        fallbackReason: null,
      });
    });

    it('trims credentials and base URL', () => {
      const config = resolvePaymentConfig({
        ...EXTERNAL_GATEWAY_ENV,
        EXTERNAL_GATEWAY_PRIVATE_KEY: '  prv_stagtest_abc  ',
        EXTERNAL_GATEWAY_INTEGRITY_SECRET: '  stagtest_integrity_xyz  ',
        EXTERNAL_GATEWAY_EVENTS_SECRET: '  stagtest_events_123  ',
        EXTERNAL_GATEWAY_BASE_URL: '  https://test.com  ',
      });

      expect(config.externalGateway).toEqual({
        privateKey: 'prv_stagtest_abc',
        integritySecret: 'stagtest_integrity_xyz',
        eventsSecret: 'stagtest_events_123',
        baseUrl: 'https://test.com',
      });
    });

    it('allows missing events secret', () => {
      const config = resolvePaymentConfig({
        ...EXTERNAL_GATEWAY_ENV,
        EXTERNAL_GATEWAY_EVENTS_SECRET: undefined,
      });

      expect(config.mode).toBe(PaymentGatewayMode.EXTERNAL_GATEWAY);
      expect(config.externalGateway?.eventsSecret).toBeNull();
    });

    it.each([
      {
        field: 'EXTERNAL_GATEWAY_PRIVATE_KEY',
        value: undefined,
      },
      {
        field: 'EXTERNAL_GATEWAY_PRIVATE_KEY',
        value: ' ',
      },
      {
        field: 'EXTERNAL_GATEWAY_INTEGRITY_SECRET',
        value: undefined,
      },
      {
        field: 'EXTERNAL_GATEWAY_INTEGRITY_SECRET',
        value: '',
      },
      {
        field: 'EXTERNAL_GATEWAY_BASE_URL',
        value: undefined,
      },
      {
        field: 'EXTERNAL_GATEWAY_BASE_URL',
        value: ' ',
      },
    ] as const)(
      'falls back to stub when $field is missing or blank',
      ({ field, value }) => {
        const config = resolvePaymentConfig({
          ...EXTERNAL_GATEWAY_ENV,
          [field]: value,
        });

        expect(config).toEqual({
          requestedMode: PaymentGatewayMode.EXTERNAL_GATEWAY,
          mode: PaymentGatewayMode.STUB,
          externalGateway: null,
          fallbackReason: expect.any(String),
        });
      },
    );

    it('falls back to stub when all required credentials are missing', () => {
      const config = resolvePaymentConfig({
        PAYMENT_GATEWAY: PaymentGatewayMode.EXTERNAL_GATEWAY,
      });

      expect(config.mode).toBe(PaymentGatewayMode.STUB);
      expect(config.externalGateway).toBeNull();
      expect(config.fallbackReason).not.toBeNull();
    });

    it('does not expose credentials when falling back to stub', () => {
      const config = resolvePaymentConfig({
        ...EXTERNAL_GATEWAY_ENV,
        EXTERNAL_GATEWAY_INTEGRITY_SECRET: undefined,
      });

      expect(config.externalGateway).toBeNull();
      expect(JSON.stringify(config)).not.toContain(
        EXTERNAL_GATEWAY_ENV.EXTERNAL_GATEWAY_PRIVATE_KEY,
      );
    });
  });
});

describe('resolvePaymentProviderCode', () => {
  it('maps stub gateway to FAKE and external_gateway to EXTERNAL_GATEWAY', () => {
    expect(resolvePaymentProviderCode(PaymentGatewayMode.STUB)).toBe(
      PaymentProviderCode.FAKE,
    );
    expect(resolvePaymentProviderCode(PaymentGatewayMode.EXTERNAL_GATEWAY)).toBe(
      PaymentProviderCode.EXTERNAL_GATEWAY,
    );
  });

  it('throws on unsupported mode', () => {
    expect(() =>
      resolvePaymentProviderCode('other' as never),
    ).toThrow(/Unsupported payment gateway mode/);
  });
});
