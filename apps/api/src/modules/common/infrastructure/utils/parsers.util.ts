import type { Prisma } from '#prisma';

export const parseDecimalToNumber = (
  value: Prisma.Decimal | null,
): number | null => {
  return value === null ? null : value.toNumber();
};
