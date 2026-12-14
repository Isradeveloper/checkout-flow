import { errAsync, okAsync } from 'neverthrow'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createEmptyCardDraft, type CardDraft } from '../../domain/card'
import type { CardTokenizerPort } from '../ports/payment/card-tokenizer.port'
import { checkoutCardTokenizationFailed } from '../../domain/errors/checkout.errors'
import { TokenizeCardUseCase } from './tokenize-card.use-case'
import { ValidateCardDraftUseCase } from './validate-card-draft.use-case'

function validDraft(): CardDraft {
  return {
    ...createEmptyCardDraft(),
    number: '4111 1111 1111 1111',
    holderName: '  Ada Lovelace ',
    expiry: '12/35',
    cvv: '123',
    installments: 1,
  }
}

describe('TokenizeCardUseCase', () => {
  let tokenize: ReturnType<typeof vi.fn<CardTokenizerPort['tokenize']>>
  let useCase: TokenizeCardUseCase

  beforeEach(() => {
    tokenize = vi.fn<CardTokenizerPort['tokenize']>(() => okAsync({ id: 'tok_test_1' }))
    useCase = new TokenizeCardUseCase(new ValidateCardDraftUseCase(), { tokenize })
  })

  it('never calls the provider when the draft is invalid', async () => {
    const result = await useCase.execute({ ...validDraft(), cvv: '1' })

    expect(result.isErr()).toBe(true)
    expect(result._unsafeUnwrapErr().code).toBe('CHECKOUT_INVALID_CARD')
    expect(tokenize).not.toHaveBeenCalled()
  })

  it('sends only normalized card fields to the tokenizer', async () => {
    const result = await useCase.execute(validDraft())

    expect(result._unsafeUnwrap()).toEqual({ id: 'tok_test_1' })
    expect(tokenize).toHaveBeenCalledWith({
      number: '4111111111111111',
      holderName: 'Ada Lovelace',
      expiry: '12/35',
      cvv: '123',
    })
  })

  it('propagates tokenizer failures without a token', async () => {
    tokenize.mockReturnValueOnce(
      errAsync(checkoutCardTokenizationFailed('Card provider is unavailable.')),
    )

    const result = await useCase.execute(validDraft())

    expect(result._unsafeUnwrapErr().code).toBe('CHECKOUT_CARD_TOKENIZATION_FAILED')
  })
})
