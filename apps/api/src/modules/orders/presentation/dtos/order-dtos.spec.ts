import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreatePendingOrderDto } from './create-pending-order.dto.js';

const valid = {
  customer: {
    firstName: 'Ana',
    lastName: 'Perez',
    email: 'ana@mail.com',
    phone: '+57 3001234567',
    identificationTypeCode: 'CC',
    identificationNumber: '1234567890',
  },
  items: [
    {
      productUid: '11111111-1111-4111-8111-111111111111',
      productName: 'Tote',
      quantity: 1,
      expectedUnitPrice: 100,
    },
  ],
};

const validatePayload = (payload: unknown) =>
  validate(plainToInstance(CreatePendingOrderDto, payload));

describe('CreatePendingOrderDto', () => {
  it('accepts valid nested payload', async () => {
    expect(await validatePayload(valid)).toEqual([]);
  });

  it('rejects empty items', async () => {
    const errors = await validatePayload({ ...valid, items: [] });
    expect(errors.map((e) => e.property)).toContain('items');
  });

  it('rejects invalid item fields', async () => {
    const errors = await validatePayload({
      ...valid,
      items: [{ productUid: 'not-uuid', quantity: 0, expectedUnitPrice: -1 }],
    });
    const itemErrors = errors.find((e) => e.property === 'items');
    const leafProps = (itemErrors?.children ?? []).flatMap((c) =>
      (c.children ?? []).map((g) => g.property),
    );
    expect(leafProps).toEqual(expect.arrayContaining(['productUid', 'quantity', 'expectedUnitPrice']));
  });

  it('rejects invalid customer fields', async () => {
    const errors = await validatePayload({
      customer: {
        firstName: '',
        lastName: 'Perez',
        email: 'bad',
        phone: '123',
        identificationTypeCode: 'XX',
        identificationNumber: '',
      },
      items: valid.items,
    });
    const customerErrors = errors.find((e) => e.property === 'customer');
    const children = (customerErrors?.children ?? []).map((c) => c.property);
    expect(children).toEqual(
      expect.arrayContaining(['firstName', 'email', 'phone', 'identificationTypeCode', 'identificationNumber']),
    );
  });
});
