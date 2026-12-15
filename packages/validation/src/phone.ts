/**
 * International phone in E.164 format, without spaces:
 * `+{countryCode}{number}`
 * Example: `+573001234567`
 *
 * The digit range matches the previous spaced format
 * (`+[1-9]\d{0,2} \d{6,14}`): 7 to 17 digits in total,
 * with the first digit non-zero.
 */
export const PHONE_E164_PATTERN = /^\+[1-9]\d{6,16}$/

export const PHONE_E164_EXAMPLE = '+573001234567'

export const PHONE_E164_MESSAGE =
  'Use format +code number without spaces (e.g. +573001234567)'

export function isPhoneE164(value: string): boolean {
  return PHONE_E164_PATTERN.test(value.trim())
}
