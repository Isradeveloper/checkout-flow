/** One or more digits. */
export const DIGITS_PATTERN = /^\d+$/

/** Digits only, or empty (for optional fields). */
export const DIGITS_OR_EMPTY_PATTERN = /^\d*$/

/** Keeps only digit characters (`0-9`). */
export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '')
}
