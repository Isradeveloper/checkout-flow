export type CardToken = {
  readonly id: string
}

/**
 * Masked card metadata that is safe to send to our API: last4 + expiry only.
 * Never the full PAN or CVV (those only live inside the provider tokenization).
 */
export type CardPayMetadata = {
  readonly cardLast4: string | null
  readonly cardExpMonth: number | null
  readonly cardExpYear: number | null
}

const CARD_TOKEN_ID_PATTERN = /^tok_[A-Za-z0-9_]+$/

export function isCardTokenId(value: unknown): value is string {
  return typeof value === 'string' && CARD_TOKEN_ID_PATTERN.test(value)
}
