/** Digits-only PAN length accepted by most networks (input max). */
export const CARD_NUMBER_MAX_LENGTH = 19

/** Max display length for a formatted PAN (digits + gap spaces). */
export const CARD_NUMBER_DISPLAY_MAX_LENGTH = CARD_NUMBER_MAX_LENGTH + 4

export const CARD_CVV_MIN_LENGTH = 3
export const CARD_CVV_MAX_LENGTH = 4

export const CARD_EXPIRY_PATTERN = /^(0[1-9]|1[0-2])\/\d{2}$/

export const CARD_NUMBER_MESSAGE = 'Enter a valid card number'
export const CARD_BRAND_NOT_ACCEPTED_MESSAGE =
  'Only Visa, Mastercard, or American Express'
export const CARD_EXPIRY_FORMAT_MESSAGE = 'Use MM/YY'
export const CARD_EXPIRY_EXPIRED_MESSAGE = 'Card is expired'
export const CARD_CVV_MESSAGE = 'Enter a 3 or 4 digit CVV'

export const CARD_CVV_ALLOWED_LENGTHS = [CARD_CVV_MIN_LENGTH, CARD_CVV_MAX_LENGTH] as const
