/**
 * International phone: `+{countryCode} {number}`
 * Example: `+57 3001234567`
 */
export const PHONE_E164_SPACED_PATTERN = /^\+[1-9]\d{0,2} \d{6,14}$/

export const PHONE_E164_SPACED_EXAMPLE = '+57 3001234567'

export const PHONE_E164_SPACED_MESSAGE =
  'Use format +code number (e.g. +57 3001234567)'

export function isPhoneE164Spaced(value: string): boolean {
  return PHONE_E164_SPACED_PATTERN.test(value.trim())
}
