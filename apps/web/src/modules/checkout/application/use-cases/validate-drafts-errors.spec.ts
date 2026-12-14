import { describe, expect, it } from 'vitest'
import { createEmptyCardDraft } from '../../domain/card'
import { createEmptyDeliveryDraft } from '../../domain/delivery'
import { ValidateCardDraftUseCase } from './validate-card-draft.use-case'
import { ValidateDeliveryDraftUseCase } from './validate-delivery-draft.use-case'

const NOW = new Date('2026-06-15T12:00:00Z')

const validCard = {
  number: '4111 1111 1111 1111',
  holderName: 'Ada Lovelace',
  expiry: '12/35',
  cvv: '123',
  installments: 1,
}

const validDelivery = {
  ...createEmptyDeliveryDraft(),
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  phone: '+57 3001234567',
  identificationTypeCode: 'CC',
  identificationNumber: '1234567890',
  address: 'Calle 1 #2-3',
  city: 'Bogotá',
  country: 'CO',
}

describe('ValidateCardDraftUseCase', () => {
  const useCase = new ValidateCardDraftUseCase()

  it('accepts a valid card and strips formatting', () => {
    const result = useCase.execute(validCard, NOW)
    expect(result.isOk()).toBe(true)
    expect(result._unsafeUnwrap().number).toBe('4111111111111111')
  })

  it('reports field errors for an empty card', () => {
    const result = useCase.execute(createEmptyCardDraft(), NOW)
    const error = result._unsafeUnwrapErr()
    expect(error.code).toBe('CHECKOUT_INVALID_CARD')
    expect(error.fieldErrors.number).toBeTruthy()
    expect(error.fieldErrors.holderName).toBeTruthy()
    expect(error.fieldErrors.expiry).toBeTruthy()
    expect(error.fieldErrors.cvv).toBeTruthy()
  })

  it('rejects an expired card', () => {
    const result = useCase.execute({ ...validCard, expiry: '01/20' }, NOW)
    expect(result._unsafeUnwrapErr().fieldErrors.expiry).toBeTruthy()
  })

  it('rejects a bad installment option', () => {
    const result = useCase.execute({ ...validCard, installments: 999 }, NOW)
    expect(result._unsafeUnwrapErr().fieldErrors.installments).toBeTruthy()
  })
})

describe('ValidateDeliveryDraftUseCase', () => {
  const useCase = new ValidateDeliveryDraftUseCase()

  it('accepts a valid delivery', () => {
    expect(useCase.execute(validDelivery).isOk()).toBe(true)
  })

  it('reports field errors for an empty delivery', () => {
    const error = useCase.execute(createEmptyDeliveryDraft())._unsafeUnwrapErr()
    expect(error.code).toBe('CHECKOUT_INVALID_DELIVERY')
    expect(error.fieldErrors.firstName).toBeTruthy()
    expect(error.fieldErrors.email).toBeTruthy()
    expect(error.fieldErrors.country).toBeFalsy()
  })

  it('rejects an invalid identification type', () => {
    const result = useCase.execute({ ...validDelivery, identificationTypeCode: 'XX' })
    expect(result._unsafeUnwrapErr().fieldErrors.identificationTypeCode).toBeTruthy()
  })
})
