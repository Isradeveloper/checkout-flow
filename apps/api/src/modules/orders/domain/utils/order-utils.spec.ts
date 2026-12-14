import { describe, expect, it } from 'vitest';
import { buildOrderNumber } from './build-order-number.js';
import { buildRequestHash } from './build-request-hash.js';
import { pricesEqual } from './prices-equal.js';

describe('buildOrderNumber', () => {
  it('builds ORD-<base36>-<8 hex>', () => {
    expect(buildOrderNumber()).toMatch(/^ORD-[0-9A-Z]+-[0-9A-F]{8}$/);
  });
});

describe('pricesEqual', () => {
  it('compares at cent precision', () => {
    expect(pricesEqual(100.001, 100.004)).toBe(true);
    expect(pricesEqual(100, 100)).toBe(true);
    expect(pricesEqual(100, 100.01)).toBe(false);
    expect(pricesEqual(0, 0.004)).toBe(true);
  });
});

describe('buildRequestHash', () => {
  const customer = {
    firstName: 'Ana',
    lastName: 'Perez',
    email: ' Ana@Mail.com ',
    phone: '+57 3001234567',
    identificationTypeCode: 'CC',
    identificationNumber: ' 123 ',
  };

  it('is deterministic regardless of item order', () => {
    const a = buildRequestHash({
      customer,
      items: [
        { productUid: 'b', quantity: 1, unitPrice: 10 },
        { productUid: 'a', quantity: 2, unitPrice: 5 },
      ],
    });
    const b = buildRequestHash({
      customer,
      items: [
        { productUid: 'a', quantity: 2, unitPrice: 5 },
        { productUid: 'b', quantity: 1, unitPrice: 10 },
      ],
    });
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });

  it('aggregates duplicate product+price lines', () => {
    const a = buildRequestHash({
      customer,
      items: [
        { productUid: 'a', quantity: 1, unitPrice: 5 },
        { productUid: 'a', quantity: 2, unitPrice: 5 },
      ],
    });
    const b = buildRequestHash({
      customer,
      items: [{ productUid: 'a', quantity: 3, unitPrice: 5 }],
    });
    expect(a).toBe(b);
  });

  it('differentiates same product with different price via secondary sort', () => {
    const a = buildRequestHash({
      customer: { ...customer, email: 'ana@mail.com', identificationNumber: '123' },
      items: [
        { productUid: 'a', quantity: 1, unitPrice: 9 },
        { productUid: 'a', quantity: 1, unitPrice: 5 },
      ],
    });
    const b = buildRequestHash({
      customer: { ...customer, email: 'ana@mail.com', identificationNumber: '123' },
      items: [
        { productUid: 'a', quantity: 1, unitPrice: 5 },
        { productUid: 'a', quantity: 1, unitPrice: 9 },
      ],
    });
    expect(a).toBe(b);
    const c = buildRequestHash({
      customer: { ...customer, email: 'ana@mail.com', identificationNumber: '123' },
      items: [{ productUid: 'a', quantity: 2, unitPrice: 5 }],
    });
    expect(a).not.toBe(c);
  });

  it('changes when customer email changes', () => {
    const base = { items: [{ productUid: 'a', quantity: 1, unitPrice: 5 }] };
    const a = buildRequestHash({
      customer: { ...customer, email: 'ana@mail.com', identificationNumber: '123' },
      ...base,
    });
    const b = buildRequestHash({
      customer: { ...customer, email: 'bob@mail.com', identificationNumber: '123' },
      ...base,
    });
    expect(a).not.toBe(b);
  });
});
