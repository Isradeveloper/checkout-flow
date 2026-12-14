import { Injectable } from '@nestjs/common';
import { ResultAsync } from 'neverthrow';
import { isPrismaException } from '../../../../common/infrastructure/prisma/is-prisma-exception.js';
import { PrismaService } from '../../../../../prisma/prisma.service.js';
import type { UpsertCustomerCommand } from '../../../application/commands/index.js';
import { CustomerRepositoryPort } from '../../../application/ports/persistence/customer.repository.port.js';
import type { Customer } from '../../../domain/entities/index.js';
import {
  customerPersistenceFailed,
  type CustomerError,
} from '../../../domain/errors/index.js';
import { mapPrismaCustomerToDomain } from './mappers/customer.mapper.js';
import { upsertCustomerByIdentification } from './transactions/upsert-customer-by-identification.js';

@Injectable()
export class PrismaCustomerRepository extends CustomerRepositoryPort {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  upsertByIdentification(
    command: UpsertCustomerCommand,
  ): ResultAsync<Customer, CustomerError> {
    return ResultAsync.fromPromise(
      upsertCustomerByIdentification(this.prisma, command),
      (cause) => {
        if (isPrismaException(cause)) {
          throw cause;
        }
        return customerPersistenceFailed();
      },
    ).map(mapPrismaCustomerToDomain);
  }
}
