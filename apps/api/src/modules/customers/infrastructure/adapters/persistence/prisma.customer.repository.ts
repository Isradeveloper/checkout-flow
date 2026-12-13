import { Injectable } from '@nestjs/common';
import { ResultAsync } from 'neverthrow';
import { PrismaService } from '../../../../../prisma/prisma.service.js';
import type { UpsertCustomerCommand } from '../../../application/commands/index.js';
import { CustomerRepositoryPort } from '../../../application/ports/persistence/customer.repository.port.js';
import type { Customer } from '../../../domain/entities/index.js';
import {
  customerPersistenceFailed,
  type CustomerError,
} from '../../../domain/errors/index.js';
import { mapPrismaCustomerToDomain } from './mappers/customer.mapper.js';

@Injectable()
export class PrismaCustomerRepository extends CustomerRepositoryPort {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  upsertByEmail(
    command: UpsertCustomerCommand,
  ): ResultAsync<Customer, CustomerError> {
    return ResultAsync.fromPromise(
      this.prisma.customer.upsert({
        where: { email: command.email },
        create: {
          firstName: command.firstName,
          lastName: command.lastName,
          email: command.email,
          phone: command.phone,
        },
        update: {
          firstName: command.firstName,
          lastName: command.lastName,
          phone: command.phone,
        },
      }),
      () => customerPersistenceFailed(),
    ).map(mapPrismaCustomerToDomain);
  }
}
