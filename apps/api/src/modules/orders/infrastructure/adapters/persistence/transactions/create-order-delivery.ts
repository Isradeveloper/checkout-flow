import type { DbClient } from '../../../../../common/domain/types/index.js';
import type { DeliverySnapshot } from '../../../../application/commands/finalize-payment.command.js';

export const createOrderDelivery = (
  client: DbClient,
  orderId: number,
  delivery: DeliverySnapshot,
) =>
  client.delivery.create({
    data: {
      orderId,
      firstName: delivery.firstName,
      lastName: delivery.lastName,
      email: delivery.email,
      phone: delivery.phone,
      identificationTypeCode: delivery.identificationTypeCode,
      identificationNumber: delivery.identificationNumber,
      address: delivery.address,
      city: delivery.city,
      state: delivery.state,
      zip: delivery.zip,
      country: delivery.country,
    },
  });
