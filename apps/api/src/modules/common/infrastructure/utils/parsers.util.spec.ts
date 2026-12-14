import { Prisma } from '#prisma';
import { describe, expect, it } from 'vitest';
import { parseDecimalToNumber } from './parsers.util.js';

describe('parseDecimalToNumber', () => {
  it('returns null for null', () => {
    expect(parseDecimalToNumber(null)).toBeNull();
  });

  it('converts a Decimal to number', () => {
    expect(parseDecimalToNumber(new Prisma.Decimal('123.45'))).toBe(123.45);
    expect(parseDecimalToNumber(new Prisma.Decimal(0))).toBe(0);
  });
});
