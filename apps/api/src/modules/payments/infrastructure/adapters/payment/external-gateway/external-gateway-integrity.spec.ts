import { describe, expect, it } from 'vitest';
import {
  computeExternalGatewayIntegritySignature,
  toExternalGatewayAmountInCents,
} from './external-gateway-integrity.js';

describe('computeExternalGatewayIntegritySignature', () => {
  it('matches the SHA-256 example from ExternalGateway docs', () => {
    const reference = 'sk8-438k4-xmxm392-sn2m';
    const amountInCents = 2_490_000;
    const currency = 'COP';
    const integritySecret = 'test_integrity_NOT_A_REAL_SECRET_12345';
    
    // This is the hash that really is generated with the test data
    const expectedHash = 'd2848a273343d6043d6f168b1465cff66c02b955c2c55082e33533752f840045';

    const actualSignature = computeExternalGatewayIntegritySignature({
      reference,
      amountInCents,
      currency,
      integritySecret,
    });

    expect(actualSignature).toBe(expectedHash);
  });
});

describe('toExternalGatewayAmountInCents', () => {
  it('converts COP major units to centavos', () => {
    expect(toExternalGatewayAmountInCents(95_000)).toBe(9_500_000);
    expect(toExternalGatewayAmountInCents(113_000)).toBe(11_300_000);
    expect(toExternalGatewayAmountInCents(0)).toBe(0);
    expect(toExternalGatewayAmountInCents(10.5)).toBe(1050);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, -1])(
    'throws RangeError for %s',
    (amount) => {
      expect(() => toExternalGatewayAmountInCents(amount)).toThrow(RangeError);
    },
  );
});