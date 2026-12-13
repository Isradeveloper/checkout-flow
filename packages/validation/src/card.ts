import valid from 'card-validator'
import { onlyDigits } from './digits.js'

/** Digits-only PAN length accepted by most networks (input max). */
export const CARD_NUMBER_MAX_LENGTH = 19

export const CARD_CVV_MIN_LENGTH = 3
export const CARD_CVV_MAX_LENGTH = 4

export const CARD_EXPIRY_PATTERN = /^(0[1-9]|1[0-2])\/\d{2}$/

export const CARD_NUMBER_MESSAGE = 'Enter a valid card number'
export const CARD_EXPIRY_FORMAT_MESSAGE = 'Use MM/YY'
export const CARD_EXPIRY_EXPIRED_MESSAGE = 'Card is expired'
export const CARD_CVV_MESSAGE = 'Enter a 3 or 4 digit CVV'

const CVV_ALLOWED_LENGTHS = [CARD_CVV_MIN_LENGTH, CARD_CVV_MAX_LENGTH]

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

/** Brand length + Luhn via Braintree `card-validator`. */
export function isCardNumberValid(value: string): boolean {
  return valid.number(value).isValid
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

export function isCvvValid(value: string): boolean {
  return valid.cvv(onlyDigits(value), CVV_ALLOWED_LENGTHS).isValid
}

export type CardExpiryParts = {
  month: number
  year: number
}

/** Parses `MM/YY` into month (1–12) and full year (e.g. 2026). */
export function parseCardExpiry(value: string): CardExpiryParts | null {
  const trimmed = value.trim()
  if (!CARD_EXPIRY_PATTERN.test(trimmed)) return null

  const [mm, yy] = trimmed.split('/')
  const month = Number(mm)
  const year = 2000 + Number(yy)

  if (month < 1 || month > 12) return null
  return { month, year }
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

/**
 * Formats a PAN with brand gaps (e.g. Visa `4111 1111 1111 1111`).
 * Falls back to groups of 4 when the brand is unknown.
 */
export function formatCardNumberInput(value: string): string {
  const digits = onlyDigits(value).slice(0, CARD_NUMBER_MAX_LENGTH)
  const gaps = valid.number(digits).card?.gaps ?? [4, 8, 12]

  let formatted = ''
  for (let i = 0; i < digits.length; i += 1) {
    if (gaps.includes(i)) formatted += ' '
    formatted += digits[i]
  }
  return formatted
}

/** Max display length for a masked PAN (digits + gap spaces). */
export const CARD_NUMBER_DISPLAY_MAX_LENGTH = CARD_NUMBER_MAX_LENGTH + 4

/**
 * Formats raw digits into `MM/YY` while typing (max 4 digits).
 */
export function formatCardExpiryInput(value: string): string {
  const digits = onlyDigits(value).slice(0, 4)
  if (digits.length <= 2) return digits
  return `${digits.slice(0, 2)}/${digits.slice(2)}`
}
