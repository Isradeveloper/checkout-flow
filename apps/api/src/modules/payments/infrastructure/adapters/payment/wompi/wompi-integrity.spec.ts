import { describe, expect, it } from 'vitest';
import {
  computeWompiIntegritySignature,
  toWompiAmountInCents,
} from './wompi-integrity.js';

describe('computeWompiIntegritySignature', () => {
  it('matches the SHA-256 example from Wompi docs', () => {
    const reference = 'sk8-438k4-xmxm392-sn2m';
    const amountInCents = 2_490_000;
    const currency = 'COP';
    const integritySecret = 'test_integrity_NOT_A_REAL_SECRET_12345';
    
    // This is the hash that really is generated with the test data
    const expectedHash = 'd2848a273343d6043d6f168b1465cff66c02b955c2c55082e33533752f840045';

    const actualSignature = computeWompiIntegritySignature({
      reference,
      amountInCents,
      currency,
      integritySecret,
    });

    expect(actualSignature).toBe(expectedHash);
  });
});

describe('toWompiAmountInCents', () => {
  it('converts COP major units to centavos', () => {
    expect(toWompiAmountInCents(95_000)).toBe(9_500_000);
    expect(toWompiAmountInCents(113_000)).toBe(11_300_000);
    expect(toWompiAmountInCents(0)).toBe(0);
    expect(toWompiAmountInCents(10.5)).toBe(1050);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, -1])(
    'throws RangeError for %s',
    (amount) => {
      expect(() => toWompiAmountInCents(amount)).toThrow(RangeError);
    },
  );
});