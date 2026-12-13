import { cardNumberLast4, isCardNumberValid } from '@checkout-flow/validation'

export type CardDraft = {
  number: string
  holderName: string
  expiry: string
  cvv: string
}

/**
 * Card fields safe for session storage: no PAN, no CVV.
 * `last4` is display-only metadata from a previous entry.
 */
export type PersistedCardDraft = {
  holderName: string
  expiry: string
  last4: string | null
}

export type CardField = keyof CardDraft

export type CardFieldErrors = Partial<Record<CardField, string>>

export const EMPTY_CARD_DRAFT: CardDraft = {
  number: '',
  holderName: '',
  expiry: '',
  cvv: '',
}

export function createEmptyCardDraft(): CardDraft {
  return { ...EMPTY_CARD_DRAFT }
}

/** Last4 only from a complete, Luhn-valid PAN — never from partial typing. */
export function last4FromValidCardNumber(number: string): string | null {
  if (!isCardNumberValid(number)) return null
  return cardNumberLast4(number)
}

/**
 * Builds the persistable card snapshot.
 * Prefer last4 from a valid live PAN; otherwise keep `fallbackLast4` (e.g. restored hint).
 */
export function toPersistedCardDraft(
  card: CardDraft,
  fallbackLast4: string | null = null,
): PersistedCardDraft {
  return {
    holderName: card.holderName,
    expiry: card.expiry,
    last4: last4FromValidCardNumber(card.number) ?? fallbackLast4,
  }
}

/** Restores non-sensitive fields; number and CVV must be re-entered. */
export function fromPersistedCardDraft(card: PersistedCardDraft): CardDraft {
  return {
    number: '',
    holderName: card.holderName,
    expiry: card.expiry,
    cvv: '',
  }
}
