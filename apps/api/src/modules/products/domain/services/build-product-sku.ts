import { randomBytes } from 'node:crypto';

export const buildProductSku = (name: string): string => {
  const slug = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const suffix = randomBytes(2).toString('hex').toUpperCase();

  return `${slug}-${suffix}`;
};
