import type { CardBrand } from '@checkout-flow/validation'
import { ok, type Result } from 'neverthrow'
import type { CardDraft } from '../../domain/card'
import { toPersistedCardDraft } from '../../domain/card'
import { shouldClearCheckoutDraft } from '../../domain/checkout-draft'
import type { DeliveryDraft } from '../../domain/delivery'
import type { CheckoutError } from '../../domain/errors/checkout.errors'
import type {
  CheckoutDraftRepositoryPort,
  CheckoutDraftUiSnapshot,
} from '../ports/persistence/checkout-draft.repository.port'

export type SaveCheckoutDraftInput = CheckoutDraftUiSnapshot & {
  delivery: DeliveryDraft
  card: CardDraft
  /** Restored/display last4 when the live PAN is empty. */
  cardLast4: string | null
  /** Restored/display brand when the live PAN is empty. */
  cardBrand: CardBrand | null
}

export class SaveCheckoutDraftUseCase {
  constructor(private readonly checkoutDraftRepository: CheckoutDraftRepositoryPort) {}

  execute(input: SaveCheckoutDraftInput): Result<void, CheckoutError> {
    const card = toPersistedCardDraft(input.card, input.cardLast4, input.cardBrand)

    if (
      shouldClearCheckoutDraft({
        delivery: input.delivery,
        card,
        step: input.step,
        isModalOpen: input.isModalOpen,
      })
    ) {
      this.checkoutDraftRepository.clear()
      return ok(undefined)
    }

    this.checkoutDraftRepository.save({
      delivery: input.delivery,
      card,
      step: input.step,
      formStep: input.formStep,
      isModalOpen: input.isModalOpen,
    })

    return ok(undefined)
  }
}
