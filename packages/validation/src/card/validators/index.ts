import valid from 'card-validator'
import { onlyDigits } from '../../digits.js'
import { isAcceptedCardBrand } from '../brands/index.js'
import { CARD_CVV_ALLOWED_LENGTHS } from '../constants/index.js'
import { parseCardExpiry } from '../parsers/index.js'

/**
 * Brand length + Luhn via Braintree `card-validator`,
 * and brand must be Visa / Mastercard / American Express.
 */
export function isCardNumberValid(value: string): boolean {
  const result = valid.number(value)
  if (!result.isValid || !result.card) return false
  return isAcceptedCardBrand(result.card.type)
}

export function isCvvValid(value: string): boolean {
  return valid.cvv(onlyDigits(value), [...CARD_CVV_ALLOWED_LENGTHS]).isValid
}

/**
 * A card with expiry MM/YY is valid through the last day of that month.
 * Uses injectable `now` so tests stay deterministic (`card-validator` expiry is clock-bound).
 */
export function isCardExpiryValid(value: string, now: Date = new Date()): boolean {
  const parts = parseCardExpiry(value)
  if (!parts) return false

  const expiresAt = new Date(parts.year, parts.month, 0, 23, 59, 59, 999)
  return expiresAt.getTime() >= now.getTime()
}
