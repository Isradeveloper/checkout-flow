import { errAsync, type ResultAsync } from 'neverthrow'
import type { CardDraft } from '../../domain/card'
import type { CardToken } from '../../domain/card-token'
import type { CheckoutError } from '../../domain/errors/checkout.errors'
import type { CardTokenizerPort } from '../ports/payment/card-tokenizer.port'
import type { ValidateCardDraftUseCase } from './validate-card-draft.use-case'

export class TokenizeCardUseCase {
  constructor(
    private readonly validateCard: ValidateCardDraftUseCase,
    private readonly cardTokenizer: CardTokenizerPort,
  ) {}

  execute(card: CardDraft): ResultAsync<CardToken, CheckoutError> {
    const validation = this.validateCard.execute(card)
    if (validation.isErr()) {
      return errAsync(validation.error)
    }

    const valid = validation.value
    return this.cardTokenizer.tokenize({
      number: valid.number,
      holderName: valid.holderName,
      expiry: valid.expiry,
      cvv: valid.cvv,
    })
  }
}
