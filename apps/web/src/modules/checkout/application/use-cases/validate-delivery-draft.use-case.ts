import { err, ok, type Result } from 'neverthrow'
import type { DeliveryDraft } from '../../domain/delivery'
import {
  checkoutInvalidDelivery,
  type CheckoutInvalidDeliveryError,
} from '../../domain/errors/checkout.errors'
import { deliveryDraftSchema, mapDeliveryFieldErrors } from '../schemas/delivery.schema'

export class ValidateDeliveryDraftUseCase {
  execute(draft: DeliveryDraft): Result<DeliveryDraft, CheckoutInvalidDeliveryError> {
    const { value, error } = deliveryDraftSchema.validate(draft, {
      abortEarly: false,
      stripUnknown: true,
    })

    if (error) {
      return err(checkoutInvalidDelivery(mapDeliveryFieldErrors(error)))
    }

    return ok(value)
  }
}
