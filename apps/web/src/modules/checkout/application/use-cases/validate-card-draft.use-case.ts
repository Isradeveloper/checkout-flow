import { err, ok, type Result } from 'neverthrow'
import type { CardDraft } from '../../domain/card'
import {
  checkoutInvalidCard,
  type CheckoutInvalidCardError,
} from '../../domain/errors/checkout.errors'
import { createCardDraftSchema, mapCardFieldErrors } from '../schemas/card.schema'

export class ValidateCardDraftUseCase {
  execute(
    draft: CardDraft,
    now: Date = new Date(),
  ): Result<CardDraft, CheckoutInvalidCardError> {
    const { value, error } = createCardDraftSchema(now).validate(draft, {
      abortEarly: false,
      stripUnknown: true,
    })

    if (error) {
      return err(checkoutInvalidCard(mapCardFieldErrors(error)))
    }

    return ok(value)
  }
}
