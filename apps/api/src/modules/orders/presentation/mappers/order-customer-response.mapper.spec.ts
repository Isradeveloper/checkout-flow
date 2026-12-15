import { describe, expect, it } from 'vitest';
import { toOrderCustomerResponse } from './order-customer-response.mapper.js';

describe('toOrderCustomerResponse', () => {
  it('maps customer with identification type code/name (sin id interno)', () => {
    const result = toOrderCustomerResponse({
      id: 10,
      uid: 'cust-1',
      firstName: 'Ana',
      lastName: 'Perez',
      email: 'ana@mail.com',
      phone: '+573001234567',
      identificationTypeId: 1,
      identificationTypeCode: 'CC',
      identificationTypeName: 'Citizenship card',
      identificationNumber: '123',
      createdAt: new Date('2026-01-01'),
      updatedAt: new Date('2026-01-01'),
    });

    expect(result).toEqual({
      id: 10,
      uid: 'cust-1',
      firstName: 'Ana',
      lastName: 'Perez',
      email: 'ana@mail.com',
      phone: '+573001234567',
      identificationTypeCode: 'CC',
      identificationTypeName: 'Citizenship card',
      identificationNumber: '123',
      createdAt: new Date('2026-01-01'),
      updatedAt: new Date('2026-01-01'),
    });
    expect(result).not.toHaveProperty('identificationTypeId');
  });
});
