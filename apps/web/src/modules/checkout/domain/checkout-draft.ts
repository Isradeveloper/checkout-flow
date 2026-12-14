import { DEFAULT_COUNTRY_ISO_A2 } from '@checkout-flow/catalog'
import type { CardDraft, PersistedCardDraft } from './card'
import type { DeliveryDraft } from './delivery'

export const CHECKOUT_STEPS = ['idle', 'form', 'summary', 'processing', 'result'] as const
export type CheckoutStep = (typeof CHECKOUT_STEPS)[number]

export const CHECKOUT_FORM_STEPS = ['delivery', 'card'] as const
export type CheckoutFormStep = (typeof CHECKOUT_FORM_STEPS)[number]

export type CheckoutDraft = {
  delivery: DeliveryDraft
  card: CardDraft
}

function hasText(value: string | null | undefined): boolean {
  return Boolean(value?.trim())
}

export function hasDeliveryDraftContent(delivery: DeliveryDraft): boolean {
  return (
    hasText(delivery.firstName) ||
    hasText(delivery.lastName) ||
    hasText(delivery.email) ||
    hasText(delivery.phone) ||
    hasText(delivery.identificationTypeCode) ||
    hasText(delivery.identificationNumber) ||
    hasText(delivery.address) ||
    hasText(delivery.city) ||
    hasText(delivery.state) ||
    hasText(delivery.zip) ||
    (hasText(delivery.country) && delivery.country !== DEFAULT_COUNTRY_ISO_A2)
  )
}

/** Content rules for what we actually write to storage (no PAN/CVV). */
export function hasPersistedCardDraftContent(card: PersistedCardDraft): boolean {
  return hasText(card.holderName) || hasText(card.expiry) || hasText(card.last4) || hasText(card.brand)
}

export function hasPersistedCheckoutDraftContent(
  delivery: DeliveryDraft,
  card: PersistedCardDraft,
): boolean {
  return hasDeliveryDraftContent(delivery) || hasPersistedCardDraftContent(card)
}

/** Empty persistable draft + closed idle form → nothing worth keeping. */
export function shouldClearCheckoutDraft(input: {
  delivery: DeliveryDraft
  card: PersistedCardDraft
  step: CheckoutStep
  isModalOpen: boolean
}): boolean {
  return (
    !hasPersistedCheckoutDraftContent(input.delivery, input.card) &&
    !input.isModalOpen &&
    input.step === 'idle'
  )
}

export function isCheckoutStep(value: string): value is CheckoutStep {
  return (CHECKOUT_STEPS as readonly string[]).includes(value)
}

export function isCheckoutFormStep(value: string): value is CheckoutFormStep {
  return (CHECKOUT_FORM_STEPS as readonly string[]).includes(value)
}
