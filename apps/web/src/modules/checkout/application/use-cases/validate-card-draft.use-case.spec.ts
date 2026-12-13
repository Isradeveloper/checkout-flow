import { describe, expect, it } from 'vitest'
import { createEmptyCardDraft } from '../../domain/card'
import { ValidateCardDraftUseCase } from './validate-card-draft.use-case'

const useCase = new ValidateCardDraftUseCase()
const now = new Date(2026, 2, 15) // Mar 15, 2026

function validDraft() {
  return {
    ...createEmptyCardDraft(),
    number: '4111111111111111',
    holderName: 'Ada Lovelace',
    expiry: '12/27',
    cvv: '123',
  }
}

describe('ValidateCardDraftUseCase', () => {
  it('accepts a complete card draft', () => {
    const result = useCase.execute(validDraft(), now)
    expect(result.isOk()).toBe(true)
    expect(result._unsafeUnwrap().number).toBe('4111111111111111')
    expect(result._unsafeUnwrap().holderName).toBe('Ada Lovelace')
  })

  it('normalizes spaced PAN and trims holder name', () => {
    const result = useCase.execute(
      {
        ...validDraft(),
        number: '4111 1111 1111 1111',
        holderName: '  Ada Lovelace  ',
      },
      now,
    )
    expect(result.isOk()).toBe(true)
    expect(result._unsafeUnwrap().number).toBe('4111111111111111')
    expect(result._unsafeUnwrap().holderName).toBe('Ada Lovelace')
  })

  it('requires all card fields', () => {
    const result = useCase.execute(createEmptyCardDraft(), now)
    expect(result.isErr()).toBe(true)
    const fieldErrors = result._unsafeUnwrapErr().fieldErrors
    expect(fieldErrors.number).toBeTruthy()
    expect(fieldErrors.holderName).toBeTruthy()
    expect(fieldErrors.expiry).toBeTruthy()
    expect(fieldErrors.cvv).toBeTruthy()
  })

  it('rejects non-Luhn card numbers', () => {
    const result = useCase.execute(
      {
        ...validDraft(),
        number: '4111111111111112',
      },
      now,
    )
    expect(result.isErr()).toBe(true)
    expect(result._unsafeUnwrapErr().fieldErrors.number).toBe('Enter a valid card number')
  })

  it('rejects short card numbers', () => {
    const result = useCase.execute(
      {
        ...validDraft(),
        number: '411111111111',
      },
      now,
    )
    expect(result.isErr()).toBe(true)
    expect(result._unsafeUnwrapErr().fieldErrors.number).toBe('Enter a valid card number')
  })

  it('rejects invalid expiry format', () => {
    const result = useCase.execute(
      {
        ...validDraft(),
        expiry: '13/27',
      },
      now,
    )
    expect(result.isErr()).toBe(true)
    expect(result._unsafeUnwrapErr().fieldErrors.expiry).toBe('Use MM/YY')
  })

  it('rejects expired cards', () => {
    const result = useCase.execute(
      {
        ...validDraft(),
        expiry: '02/26',
      },
      now,
    )
    expect(result.isErr()).toBe(true)
    expect(result._unsafeUnwrapErr().fieldErrors.expiry).toBe('Card is expired')
  })

  it('accepts expiry in the current month', () => {
    const result = useCase.execute(
      {
        ...validDraft(),
        expiry: '03/26',
      },
      now,
    )
    expect(result.isOk()).toBe(true)
  })

  it('rejects CVV outside 3–4 digits', () => {
    const tooShort = useCase.execute({ ...validDraft(), cvv: '12' }, now)
    expect(tooShort.isErr()).toBe(true)
    expect(tooShort._unsafeUnwrapErr().fieldErrors.cvv).toBe('Enter a 3 or 4 digit CVV')

    const tooLong = useCase.execute({ ...validDraft(), cvv: '12345' }, now)
    expect(tooLong.isErr()).toBe(true)
    expect(tooLong._unsafeUnwrapErr().fieldErrors.cvv).toBe('Enter a 3 or 4 digit CVV')
  })

  it('accepts 4-digit CVV', () => {
    const result = useCase.execute({ ...validDraft(), cvv: '1234' }, now)
    expect(result.isOk()).toBe(true)
    expect(result._unsafeUnwrap().cvv).toBe('1234')
  })
})
