import type { ResultAsync } from 'neverthrow';
import type { UpsertCustomerCommand } from '../../commands/index.js';
import type { Customer } from '../../../domain/entities/index.js';
import type { CustomerError } from '../../../domain/errors/index.js';

export abstract class CustomerRepositoryPort {
  abstract upsertByIdentification(
    command: UpsertCustomerCommand,
  ): ResultAsync<Customer, CustomerError>;
}

export const CUSTOMER_REPOSITORY_PORT = 'CUSTOMER_REPOSITORY_PORT';
