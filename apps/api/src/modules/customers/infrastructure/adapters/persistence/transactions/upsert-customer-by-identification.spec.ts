import { describe, expect, it, vi } from 'vitest';
import { upsertCustomerByIdentification } from './upsert-customer-by-identification.js';

const command = {
  firstName: 'Ana',
  lastName: 'Perez',
  email: 'ana@mail.com',
  phone: '+57 3001234567',
  identificationTypeCode: 'CC',
  identificationNumber: '123',
};

describe('upsertCustomerByIdentification', () => {
  it('upserts using the resolved identification type', async () => {
    const upsert = vi.fn().mockResolvedValue({ id: 1 });
    const client = {
      identificationType: { findUnique: vi.fn().mockResolvedValue({ id: 7, code: 'CC' }) },
      customer: { upsert },
    };

    const result = await upsertCustomerByIdentification(client as never, command);

    expect(result).toEqual({ id: 1 });
    expect(upsert).toHaveBeenCalledWith({
      where: {
        identificationTypeId_identificationNumber: {
          identificationTypeId: 7,
          identificationNumber: '123',
        },
      },
      create: expect.objectContaining({ identificationTypeId: 7 }),
      update: expect.objectContaining({ email: 'ana@mail.com' }),
    });
  });

  it('throws when identification type is missing', async () => {
    const client = {
      identificationType: { findUnique: vi.fn().mockResolvedValue(null) },
      customer: { upsert: vi.fn() },
    };

    await expect(
      upsertCustomerByIdentification(client as never, command),
    ).rejects.toThrow('Identification type not found: CC');
  });
});
