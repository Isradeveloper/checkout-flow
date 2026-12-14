import { describe, expect, it } from 'vitest';
import { mapPrismaCustomerToDomain } from './customer.mapper.js';

describe('mapPrismaCustomerToDomain', () => {
  it('maps all fields', () => {
    const now = new Date('2026-01-01');
    expect(
      mapPrismaCustomerToDomain({
        id: 1,
        uid: 'c1',
        firstName: 'Ana',
        lastName: 'Perez',
        email: 'ana@mail.com',
        phone: '+57 3001234567',
        identificationTypeId: 2,
        identificationNumber: '123',
        createdAt: now,
        updatedAt: now,
      } as never),
    ).toEqual({
      id: 1,
      uid: 'c1',
      firstName: 'Ana',
      lastName: 'Perez',
      email: 'ana@mail.com',
      phone: '+57 3001234567',
      identificationTypeId: 2,
      identificationNumber: '123',
      createdAt: now,
      updatedAt: now,
    });
  });
});
