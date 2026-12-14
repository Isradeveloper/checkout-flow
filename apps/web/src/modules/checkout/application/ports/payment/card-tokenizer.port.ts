import type { ResultAsync } from 'neverthrow'
import type { CardToken } from '../../../domain/card-token'
import type { CardDraft } from '../../../domain/card'
import type { CheckoutCardTokenizationError } from '../../../domain/errors/checkout.errors'

export type TokenizeCardInput = Pick<CardDraft, 'number' | 'holderName' | 'expiry' | 'cvv'>

export interface CardTokenizerPort {
  tokenize(input: TokenizeCardInput): ResultAsync<CardToken, CheckoutCardTokenizationError>
}
