import { okAsync } from 'neverthrow';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Customer } from '../../domain/entities/index.js';
import { CustomerRepositoryPort } from '../ports/persistence/customer.repository.port.js';
import { UpsertCustomerUseCase } from './upsert-customer.use-case.js';

class FakeCustomerRepository extends CustomerRepositoryPort {
  upsertByIdentification = vi.fn();
}

describe('UpsertCustomerUseCase', () => {
  let repository: FakeCustomerRepository;
  let useCase: UpsertCustomerUseCase;

  beforeEach(() => {
    repository = new FakeCustomerRepository();
    useCase = new UpsertCustomerUseCase(repository);
  });

  it('normalizes email before upserting', async () => {
    const customer: Customer = {
      id: 1,
      uid: '11111111-1111-1111-1111-111111111111',
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana@mail.com',
      phone: '+57 3001234567',
      identificationTypeId: 1,
      identificationNumber: '1234567890',
      createdAt: new Date('2026-01-01'),
      updatedAt: new Date('2026-01-01'),
    };

    repository.upsertByIdentification.mockReturnValue(okAsync(customer));

    const result = await useCase.execute({
      firstName: 'Ana',
      lastName: 'Pérez',
      email: '  Ana@Mail.COM  ',
      phone: '+57 3001234567',
      identificationTypeCode: 'CC',
      identificationNumber: '1234567890',
    });

    expect(result.isOk()).toBe(true);
    expect(repository.upsertByIdentification).toHaveBeenCalledWith({
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana@mail.com',
      phone: '+57 3001234567',
      identificationTypeCode: 'CC',
      identificationNumber: '1234567890',
    });
  });
});
