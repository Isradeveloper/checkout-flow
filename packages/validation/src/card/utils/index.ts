import valid from 'card-validator'
import { onlyDigits } from '../../digits.js'
import { CARD_NUMBER_MAX_LENGTH } from '../constants/index.js'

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

/**
 * Formats raw digits into `MM/YY` while typing (max 4 digits).
 */
export function formatCardExpiryInput(value: string): string {
  const digits = onlyDigits(value).slice(0, 4)
  if (digits.length <= 2) return digits
  return `${digits.slice(0, 2)}/${digits.slice(2)}`
}

/** Last 4 PAN digits for safe display / draft metadata. */
export function cardNumberLast4(value: string): string | null {
  const digits = onlyDigits(value)
  if (digits.length < 4) return null
  return digits.slice(-4)
}
