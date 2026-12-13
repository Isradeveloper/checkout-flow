import { randomUUID } from 'node:crypto';

export const buildOrderNumber = (): string => {
  const stamp = Date.now().toString(36).toUpperCase();
  const suffix = randomUUID().slice(0, 8).toUpperCase();
  return `ORD-${stamp}-${suffix}`;
};
