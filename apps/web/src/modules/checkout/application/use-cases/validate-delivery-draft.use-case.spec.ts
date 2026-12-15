import { describe, expect, it } from 'vitest'
import { createEmptyDeliveryDraft } from '../../domain/delivery'
import { ValidateDeliveryDraftUseCase } from './validate-delivery-draft.use-case'

const useCase = new ValidateDeliveryDraftUseCase()

function validDraft() {
  return {
    ...createEmptyDeliveryDraft(),
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'ada@example.com',
    phone: '+573001234567',
    identificationTypeCode: 'CC',
    identificationNumber: '1234567890',
    address: 'Calle 1 #2-3',
    city: 'Bogotá',
    country: 'CO',
  }
}

describe('ValidateDeliveryDraftUseCase', () => {
  it('accepts a complete delivery draft', () => {
    const result = useCase.execute(validDraft())
    expect(result.isOk()).toBe(true)
    expect(result._unsafeUnwrap().firstName).toBe('Ada')
    expect(result._unsafeUnwrap().email).toBe('ada@example.com')
    expect(result._unsafeUnwrap().identificationTypeCode).toBe('CC')
    expect(result._unsafeUnwrap().country).toBe('CO')
  })

  it('trims whitespace on success', () => {
    const result = useCase.execute({
      ...validDraft(),
      firstName: '  Ada  ',
      city: '  Bogotá ',
    })
    expect(result.isOk()).toBe(true)
    expect(result._unsafeUnwrap().firstName).toBe('Ada')
    expect(result._unsafeUnwrap().city).toBe('Bogotá')
  })

  it('requires core delivery fields', () => {
    const result = useCase.execute(createEmptyDeliveryDraft())
    expect(result.isErr()).toBe(true)
    const fieldErrors = result._unsafeUnwrapErr().fieldErrors
    expect(fieldErrors.firstName).toBeTruthy()
    expect(fieldErrors.lastName).toBeTruthy()
    expect(fieldErrors.email).toBeTruthy()
    expect(fieldErrors.phone).toBeTruthy()
    expect(fieldErrors.identificationTypeCode).toBeTruthy()
    expect(fieldErrors.identificationNumber).toBeTruthy()
    expect(fieldErrors.address).toBeTruthy()
    expect(fieldErrors.city).toBeTruthy()
  })

  it('rejects invalid email', () => {
    const result = useCase.execute({
      ...validDraft(),
      email: 'not-an-email',
    })
    expect(result.isErr()).toBe(true)
    expect(result._unsafeUnwrapErr().fieldErrors.email).toBe('Enter a valid email')
  })

  it('rejects phone without +code number format', () => {
    const result = useCase.execute({
      ...validDraft(),
      phone: '3001234567',
    })
    expect(result.isErr()).toBe(true)
    expect(result._unsafeUnwrapErr().fieldErrors.phone).toBe(
      'Use format +code number without spaces (e.g. +573001234567)',
    )
  })

  it('rejects whitespace-only required fields', () => {
    const result = useCase.execute({
      ...validDraft(),
      firstName: '   ',
      city: '\t  ',
    })
    expect(result.isErr()).toBe(true)
    expect(result._unsafeUnwrapErr().fieldErrors.firstName).toBe('First name is required')
    expect(result._unsafeUnwrapErr().fieldErrors.city).toBe('City is required')
  })

  it('allows optional state and zip to stay empty', () => {
    const result = useCase.execute(validDraft())
    expect(result.isOk()).toBe(true)
    expect(result._unsafeUnwrap().state).toBeNull()
    expect(result._unsafeUnwrap().zip).toBeNull()
  })

  it('converts whitespace-only optional fields to null', () => {
    const result = useCase.execute({
      ...validDraft(),
      state: '   ',
      zip: '\t',
    })
    expect(result.isOk()).toBe(true)
    expect(result._unsafeUnwrap().state).toBeNull()
    expect(result._unsafeUnwrap().zip).toBeNull()
  })

  it('rejects non-numeric zip', () => {
    const result = useCase.execute({
      ...validDraft(),
      zip: '12AB',
    })
    expect(result.isErr()).toBe(true)
    expect(result._unsafeUnwrapErr().fieldErrors.zip).toBe('ZIP must contain only numbers')
  })

  it('accepts numeric zip', () => {
    const result = useCase.execute({
      ...validDraft(),
      zip: '110111',
    })
    expect(result.isOk()).toBe(true)
    expect(result._unsafeUnwrap().zip).toBe('110111')
  })

  it('rejects unknown country codes', () => {
    const result = useCase.execute({
      ...validDraft(),
      country: 'XX',
    })
    expect(result.isErr()).toBe(true)
    expect(result._unsafeUnwrapErr().fieldErrors.country).toBe('Select a valid country')
  })
})
