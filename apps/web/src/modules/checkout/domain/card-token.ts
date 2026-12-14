export type CardToken = {
  readonly id: string
}

const CARD_TOKEN_ID_PATTERN = /^tok_[A-Za-z0-9_]+$/

export function isCardTokenId(value: unknown): value is string {
  return typeof value === 'string' && CARD_TOKEN_ID_PATTERN.test(value)
}
