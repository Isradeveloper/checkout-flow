import type { DbClient } from '../../../../../common/domain/types/index.js';
import type { UpsertCustomerCommand } from '../../../../application/commands/index.js';

export const upsertCustomerByEmail = (
  client: DbClient,
  command: UpsertCustomerCommand,
) =>
  client.customer.upsert({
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
  });
