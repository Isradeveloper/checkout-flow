export type CardDraft = {
  number: string
  holderName: string
  expiry: string
  cvv: string
}

export type CardField = keyof CardDraft

export type CardFieldErrors = Partial<Record<CardField, string>>

export const EMPTY_CARD_DRAFT: CardDraft = {
  number: '',
  holderName: '',
  expiry: '',
  cvv: '',
}

export function createEmptyCardDraft(): CardDraft {
  return { ...EMPTY_CARD_DRAFT }
}
