import { okAsync } from 'neverthrow';
import { describe, expect, it, vi } from 'vitest';
import { CustomerController } from './customer.controller.js';

describe('CustomerController', () => {
  it('upserts via use case with mapped command', async () => {
    const customer = {
      id: 1,
      uid: 'c1',
      firstName: 'Ana',
      lastName: 'Perez',
      email: 'ana@mail.com',
      phone: '+57 3001234567',
      identificationTypeId: 1,
      identificationNumber: '123',
      createdAt: new Date('2026-01-01'),
      updatedAt: new Date('2026-01-01'),
    };
    const useCase = { execute: vi.fn().mockReturnValue(okAsync(customer)) };
    const controller = new CustomerController(useCase as never);

    const result = await controller.upsert({
      firstName: 'Ana',
      lastName: 'Perez',
      email: 'ana@mail.com',
      phone: '+57 3001234567',
      identificationTypeCode: 'CC',
      identificationNumber: ' 123 ',
    } as never);

    expect(result).toBe(customer);
    expect(useCase.execute).toHaveBeenCalledWith({
      firstName: 'Ana',
      lastName: 'Perez',
      email: 'ana@mail.com',
      phone: '+57 3001234567',
      identificationTypeCode: 'CC',
      identificationNumber: '123',
    });
  });
});
