import { DEFAULT_CARD_INSTALLMENTS } from '@checkout-flow/catalog'
import {
  cardNumberLast4,
  detectCardBrand,
  isCardNumberValid,
  type CardBrand,
} from '@checkout-flow/validation'

export type CardDraft = {
  number: string
  holderName: string
  expiry: string
  cvv: string
  installments: number
}

/**
 * Card fields safe for session storage: no PAN, no CVV.
 * `last4` / `brand` are display-only metadata from a previous entry.
 */
export type PersistedCardDraft = {
  holderName: string
  expiry: string
  last4: string | null
  brand: CardBrand | null
  installments: number
}

export type CardField = keyof CardDraft

export type CardFieldErrors = Partial<Record<CardField, string>>

export const EMPTY_CARD_DRAFT: CardDraft = {
  number: '',
  holderName: '',
  expiry: '',
  cvv: '',
  installments: DEFAULT_CARD_INSTALLMENTS,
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
 * Parses the `MM/YY` expiry typed in the form into full-year parts.
 * Returns nulls when the expiry is incomplete (e.g. `1/` while typing).
 */
export function parseCardExpiry(expiry: string): { month: number | null; year: number | null } {
  const match = expiry.trim().match(/^(\d{2})\/(\d{2})$/)
  if (!match) return { month: null, year: null }

  const month = Number(match[1])
  const shortYear = Number(match[2])
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return { month: null, year: null }
  }

  return { month, year: 2000 + shortYear }
}

/** Brand only from a complete, Luhn-valid PAN — same gate as last4. */
export function brandFromValidCardNumber(number: string): CardBrand | null {
  if (!isCardNumberValid(number)) return null
  return detectCardBrand(number)
}

/**
 * Builds the persistable card snapshot.
 * Prefer last4/brand from a valid live PAN; otherwise keep fallbacks (e.g. restored hints).
 */
export function toPersistedCardDraft(
  card: CardDraft,
  fallbackLast4: string | null = null,
  fallbackBrand: CardBrand | null = null,
): PersistedCardDraft {
  return {
    holderName: card.holderName,
    expiry: card.expiry,
    last4: last4FromValidCardNumber(card.number) ?? fallbackLast4,
    brand: brandFromValidCardNumber(card.number) ?? fallbackBrand,
    installments: card.installments,
  }
}

/** Restores non-sensitive fields; number and CVV must be re-entered. */
export function fromPersistedCardDraft(card: PersistedCardDraft): CardDraft {
  return {
    number: '',
    holderName: card.holderName,
    expiry: card.expiry,
    cvv: '',
    installments: card.installments,
  }
}
