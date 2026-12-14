import { createHash } from 'node:crypto';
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
    const integritySecret = 'prod_integrity_Z5mMke9x0k8gpErbDqwrJXMqsI6SFli6';

    const expected = createHash('sha256')
      .update(
        `${reference}${amountInCents}${currency}${integritySecret}`,
        'utf8',
      )
      .digest('hex');

    expect(
      computeWompiIntegritySignature({
        reference,
        amountInCents,
        currency,
        integritySecret,
      }),
    ).toBe(expected);

    expect(expected).toBe(
      '37c8407747e595535433ef8f6a811d853cd943046624a0ec04662b17bbf33bf5',
    );
  });
});

describe('toWompiAmountInCents', () => {
  it('converts COP major units to centavos', () => {
    expect(toWompiAmountInCents(95_000)).toBe(9_500_000);
    expect(toWompiAmountInCents(113_000)).toBe(11_300_000);
  });
});