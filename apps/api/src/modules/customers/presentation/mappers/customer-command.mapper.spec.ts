import { describe, expect, it } from 'vitest';
import { toUpsertCustomerCommand } from './customer-command.mapper.js';

describe('toUpsertCustomerCommand', () => {
  it('maps dto trimming identificationNumber', () => {
    expect(
      toUpsertCustomerCommand({
        firstName: 'Ana',
        lastName: 'Perez',
        email: 'ana@mail.com',
        phone: '+57 3001234567',
        identificationTypeCode: 'CC',
        identificationNumber: '  123  ',
      } as never),
    ).toEqual({
      firstName: 'Ana',
      lastName: 'Perez',
      email: 'ana@mail.com',
      phone: '+57 3001234567',
      identificationTypeCode: 'CC',
      identificationNumber: '123',
    });
  });
});
