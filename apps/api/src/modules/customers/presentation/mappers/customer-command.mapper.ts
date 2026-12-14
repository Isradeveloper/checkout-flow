import type { UpsertCustomerCommand } from '../../application/commands/index.js';
import type { UpsertCustomerDto } from '../dtos/upsert-customer.dto.js';

export const toUpsertCustomerCommand = (
  dto: UpsertCustomerDto,
): UpsertCustomerCommand => ({
  firstName: dto.firstName,
  lastName: dto.lastName,
  email: dto.email,
  phone: dto.phone,
  identificationTypeCode: dto.identificationTypeCode,
  identificationNumber: dto.identificationNumber.trim(),
});
