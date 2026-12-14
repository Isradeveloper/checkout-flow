import type { DbClient } from '../../../../../common/domain/types/index.js';
import type { UpsertCustomerCommand } from '../../../../application/commands/index.js';

export const upsertCustomerByIdentification = async (
  client: DbClient,
  command: UpsertCustomerCommand,
) => {
  const identificationType = await client.identificationType.findUnique({
    where: { code: command.identificationTypeCode },
  });

  if (!identificationType) {
    throw new Error(
      `Identification type not found: ${command.identificationTypeCode}`,
    );
  }

  return client.customer.upsert({
    where: {
      identificationTypeId_identificationNumber: {
        identificationTypeId: identificationType.id,
        identificationNumber: command.identificationNumber,
      },
    },
    create: {
      firstName: command.firstName,
      lastName: command.lastName,
      email: command.email,
      phone: command.phone,
      identificationTypeId: identificationType.id,
      identificationNumber: command.identificationNumber,
    },
    update: {
      firstName: command.firstName,
      lastName: command.lastName,
      email: command.email,
      phone: command.phone,
    },
  });
};
