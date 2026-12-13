import { CARD_EXPIRY_PATTERN } from '../constants/index.js'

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
