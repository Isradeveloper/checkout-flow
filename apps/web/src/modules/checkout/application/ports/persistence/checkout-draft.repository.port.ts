import type { PersistedCardDraft } from '../../../domain/card'
import type { CheckoutFormStep, CheckoutStep } from '../../../domain/checkout-draft'
import type { DeliveryDraft } from '../../../domain/delivery'

export type CheckoutDraftUiSnapshot = {
  step: CheckoutStep
  formStep: CheckoutFormStep
  isModalOpen: boolean
}

export type CheckoutDraftSnapshot = CheckoutDraftUiSnapshot & {
  delivery: DeliveryDraft
  card: PersistedCardDraft
}

export interface CheckoutDraftRepositoryPort {
  get(): CheckoutDraftSnapshot | null
  save(snapshot: CheckoutDraftSnapshot): void
  clear(): void
}
