import valid from 'card-validator'
import { onlyDigits } from '../../digits.js'

/**
 * Built-in `credit-card-type` / `card-validator` brand ids (documented for UI mapping).
 * Detection is not limited to this list — unknown types still pass through as strings.
 */
export const CARD_BRANDS = [
  'visa',
  'mastercard',
  'american-express',
  'diners-club',
  'discover',
  'jcb',
  'unionpay',
  'maestro',
  'elo',
  'mir',
  'hiper',
  'hipercard',
  'verve',
  'naranja',
  'troy',
] as const

export type CardBrand = (typeof CARD_BRANDS)[number] | (string & {})

/** Brands accepted by checkout (Visa, Mastercard, American Express). */
export const ACCEPTED_CARD_BRANDS = [
  'visa',
  'mastercard',
  'american-express',
] as const

export type AcceptedCardBrand = (typeof ACCEPTED_CARD_BRANDS)[number]

export function isAcceptedCardBrand(
  value: string | null | undefined,
): value is AcceptedCardBrand {
  if (!value) return false
  return (ACCEPTED_CARD_BRANDS as readonly string[]).includes(value)
}

/**
 * Returns `card-validator` brand `type` for the PAN, or `null` if unknown / invalid.
 * Hints brand while typing (incomplete length); clears once the PAN hits a brand
 * length but fails Luhn / validity so invalid numbers do not stay “selected”.
 */
export function detectCardBrand(value: string): CardBrand | null {
  const result = valid.number(value)
  if (!result.card) return null
  if (result.isValid) return result.card.type

  const digits = onlyDigits(value)
  if (result.card.lengths.includes(digits.length)) return null
  if (!result.isPotentiallyValid) return null

  return result.card.type
}
