import { describe, expect, it } from 'vitest';
import { envValidationSchema } from './config.validation.js';

describe('envValidationSchema', () => {
  it('accepts a minimal valid env', () => {
    const { error, value } = envValidationSchema.validate(
      {
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
        PAYMENT_GATEWAY: 'stub',
      },
      { allowUnknown: true },
    );

    expect(error).toBeUndefined();
    expect(value.DATABASE_URL).toContain('postgresql://');
    expect(value.NODE_ENV).toBe('development');
  });

  it('rejects missing DATABASE_URL', () => {
    const { error } = envValidationSchema.validate(
      { PAYMENT_GATEWAY: 'stub' },
      { allowUnknown: true },
    );

    expect(error?.message).toContain('DATABASE_URL');
  });

  it('rejects invalid PAYMENT_GATEWAY', () => {
    const { error } = envValidationSchema.validate(
      {
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
        PAYMENT_GATEWAY: 'other',
      },
      { allowUnknown: true },
    );

    expect(error).toBeDefined();
  });

  it('accepts external_gateway variables', () => {
    const { error } = envValidationSchema.validate(
      {
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
        PAYMENT_GATEWAY: 'external_gateway',
        EXTERNAL_GATEWAY_PRIVATE_KEY: 'prv_test',
        EXTERNAL_GATEWAY_INTEGRITY_SECRET: 'secret',
        EXTERNAL_GATEWAY_BASE_URL: 'https://sandbox.external-gateway.example/v1',
      },
      { allowUnknown: true },
    );

    expect(error).toBeUndefined();
  });
});
