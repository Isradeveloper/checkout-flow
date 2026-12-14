import { describe, expect, it } from 'vitest';

import { PaymentProviderCode } from '@checkout-flow/catalog';
import {
  PaymentGatewayMode,
  resolvePaymentConfig,
  resolvePaymentProviderCode,
  type PaymentEnvInput,
} from './payment.config.js';

const WOMPI_ENV: PaymentEnvInput = {
  PAYMENT_GATEWAY: PaymentGatewayMode.WOMPI,
  WOMPI_PRIVATE_KEY: 'prv_stagtest_abc',
  WOMPI_INTEGRITY_SECRET: 'stagtest_integrity_xyz',
  WOMPI_EVENTS_SECRET: 'stagtest_events_123',
  WOMPI_BASE_URL: 'https://test.com',
};

describe('resolvePaymentConfig', () => {
  describe('STUB gateway', () => {
    it('uses stub when explicitly requested', () => {
      const config = resolvePaymentConfig({
        ...WOMPI_ENV,
        PAYMENT_GATEWAY: PaymentGatewayMode.STUB,
      });

      expect(config).toEqual({
        requestedMode: PaymentGatewayMode.STUB,
        mode: PaymentGatewayMode.STUB,
        wompi: null,
        fallbackReason: null,
      });
    });
  });

  describe('WOMPI gateway', () => {
    it('uses wompi when all required credentials are configured', () => {
      const config = resolvePaymentConfig(WOMPI_ENV);

      expect(config).toEqual({
        requestedMode: PaymentGatewayMode.WOMPI,
        mode: PaymentGatewayMode.WOMPI,
        wompi: {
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
        ...WOMPI_ENV,
        WOMPI_PRIVATE_KEY: '  prv_stagtest_abc  ',
        WOMPI_INTEGRITY_SECRET: '  stagtest_integrity_xyz  ',
        WOMPI_EVENTS_SECRET: '  stagtest_events_123  ',
        WOMPI_BASE_URL: '  https://test.com  ',
      });

      expect(config.wompi).toEqual({
        privateKey: 'prv_stagtest_abc',
        integritySecret: 'stagtest_integrity_xyz',
        eventsSecret: 'stagtest_events_123',
        baseUrl: 'https://test.com',
      });
    });

    it('allows missing events secret', () => {
      const config = resolvePaymentConfig({
        ...WOMPI_ENV,
        WOMPI_EVENTS_SECRET: undefined,
      });

      expect(config.mode).toBe(PaymentGatewayMode.WOMPI);
      expect(config.wompi?.eventsSecret).toBeNull();
    });

    it.each([
      {
        field: 'WOMPI_PRIVATE_KEY',
        value: undefined,
      },
      {
        field: 'WOMPI_PRIVATE_KEY',
        value: ' ',
      },
      {
        field: 'WOMPI_INTEGRITY_SECRET',
        value: undefined,
      },
      {
        field: 'WOMPI_INTEGRITY_SECRET',
        value: '',
      },
      {
        field: 'WOMPI_BASE_URL',
        value: undefined,
      },
      {
        field: 'WOMPI_BASE_URL',
        value: ' ',
      },
    ] as const)(
      'falls back to stub when $field is missing or blank',
      ({ field, value }) => {
        const config = resolvePaymentConfig({
          ...WOMPI_ENV,
          [field]: value,
        });

        expect(config).toEqual({
          requestedMode: PaymentGatewayMode.WOMPI,
          mode: PaymentGatewayMode.STUB,
          wompi: null,
          fallbackReason: expect.any(String),
        });
      },
    );

    it('falls back to stub when all required credentials are missing', () => {
      const config = resolvePaymentConfig({
        PAYMENT_GATEWAY: PaymentGatewayMode.WOMPI,
      });

      expect(config.mode).toBe(PaymentGatewayMode.STUB);
      expect(config.wompi).toBeNull();
      expect(config.fallbackReason).not.toBeNull();
    });

    it('does not expose credentials when falling back to stub', () => {
      const config = resolvePaymentConfig({
        ...WOMPI_ENV,
        WOMPI_INTEGRITY_SECRET: undefined,
      });

      expect(config.wompi).toBeNull();
      expect(JSON.stringify(config)).not.toContain(
        WOMPI_ENV.WOMPI_PRIVATE_KEY,
      );
    });
  });
});

describe('resolvePaymentProviderCode', () => {
  it('maps stub gateway to FAKE and wompi to WOMPI', () => {
    expect(resolvePaymentProviderCode(PaymentGatewayMode.STUB)).toBe(
      PaymentProviderCode.FAKE,
    );
    expect(resolvePaymentProviderCode(PaymentGatewayMode.WOMPI)).toBe(
      PaymentProviderCode.WOMPI,
    );
  });

  it('throws on unsupported mode', () => {
    expect(() =>
      resolvePaymentProviderCode('other' as never),
    ).toThrow(/Unsupported payment gateway mode/);
  });
});
