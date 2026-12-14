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

  it('accepts wompi variables', () => {
    const { error } = envValidationSchema.validate(
      {
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
        PAYMENT_GATEWAY: 'wompi',
        WOMPI_PRIVATE_KEY: 'prv_test',
        WOMPI_INTEGRITY_SECRET: 'secret',
        WOMPI_BASE_URL: 'https://sandbox.wompi.co/v1',
      },
      { allowUnknown: true },
    );

    expect(error).toBeUndefined();
  });
});
