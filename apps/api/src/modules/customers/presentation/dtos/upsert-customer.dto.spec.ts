import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { UpsertCustomerDto } from './upsert-customer.dto.js';

const base = {
  firstName: ' Ana ',
  lastName: ' Perez ',
  email: '  ANA@Mail.COM ',
  phone: '+57 3001234567',
  identificationTypeCode: 'CC',
  identificationNumber: '1234567890',
};

describe('UpsertCustomerDto', () => {
  it('accepts valid payload applying trim/lowercase transforms', async () => {
    const instance = plainToInstance(UpsertCustomerDto, base);
    expect(await validate(instance)).toEqual([]);
    expect(instance.firstName).toBe('Ana');
    expect(instance.email).toBe('ana@mail.com');
  });

  it('rejects invalid email/phone/type', async () => {
    const instance = plainToInstance(UpsertCustomerDto, {
      ...base,
      email: 'not-email',
      phone: '123',
      identificationTypeCode: 'XX',
    });
    const errors = await validate(instance);
    const props = errors.map((e) => e.property);
    expect(props).toEqual(expect.arrayContaining(['email', 'phone', 'identificationTypeCode']));
  });
});
