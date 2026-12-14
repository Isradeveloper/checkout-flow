import { createHash } from 'node:crypto';

export type WompiIntegrityInput = {
  reference: string;
  amountInCents: number;
  currency: string;
  integritySecret: string;
};

/** SHA-256 hex per Wompi docs: reference + amount_in_cents + currency + integrity_secret. */
export function computeWompiIntegritySignature(
  input: WompiIntegrityInput,
): string {
  const payload =
    `${input.reference}` +
    `${input.amountInCents}` +
    `${input.currency}` +
    `${input.integritySecret}`;

  return createHash('sha256').update(payload, 'utf8').digest('hex');
}

export function toWompiAmountInCents(amountInMajorUnits: number): number {
  if (!Number.isFinite(amountInMajorUnits) || amountInMajorUnits < 0) {
    throw new RangeError('Invalid payment amount');
  }

  return Math.round(amountInMajorUnits * 100);
}