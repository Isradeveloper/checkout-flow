import { Inject, Injectable } from '@nestjs/common';
import type { Result } from 'neverthrow';
import type { UpsertCustomerCommand } from '../commands/upsert-customer.command.js';
import type { Customer } from '../../domain/entities/index.js';
import type { CustomerError } from '../../domain/errors/index.js';
import { normalizeCustomerEmail } from '../../domain/utils/normalize-customer-email.js';
import {
  CUSTOMER_REPOSITORY_PORT,
  CustomerRepositoryPort,
} from '../ports/persistence/customer.repository.port.js';

@Injectable()
export class UpsertCustomerUseCase {
  constructor(
    @Inject(CUSTOMER_REPOSITORY_PORT)
    private readonly customerRepository: CustomerRepositoryPort,
  ) {}

  async execute(
    command: UpsertCustomerCommand,
  ): Promise<Result<Customer, CustomerError>> {
    return this.customerRepository.upsertByIdentification({
      ...command,
      email: normalizeCustomerEmail(command.email),
      identificationNumber: command.identificationNumber.trim(),
    });
  }
}
