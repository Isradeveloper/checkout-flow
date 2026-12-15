import { describe, expect, it } from 'vitest'
import { fromPersistedCardDraft, parseCardExpiry, toPersistedCardDraft } from './card'

describe('parseCardExpiry', () => {
  it('parses MM/YY into month and full year', () => {
    expect(parseCardExpiry('12/30')).toEqual({ month: 12, year: 2030 })
    expect(parseCardExpiry('01/26')).toEqual({ month: 1, year: 2026 })
  })

  it('returns nulls for incomplete or invalid expiry', () => {
    expect(parseCardExpiry('')).toEqual({ month: null, year: null })
    expect(parseCardExpiry('1/')).toEqual({ month: null, year: null })
    expect(parseCardExpiry('13/30')).toEqual({ month: null, year: null })
  })
})

describe('persisted card draft helpers', () => {
  it('keeps holder/expiry, last4 and brand, never the PAN or CVV', () => {
    expect(
      toPersistedCardDraft({
        number: '4111111111111111',
        holderName: 'Ada Lovelace',
        expiry: '12/30',
        cvv: '123',
        installments: 3,
      }),
    ).toEqual({
      holderName: 'Ada Lovelace',
      expiry: '12/30',
      last4: '1111',
      brand: 'visa',
      installments: 3,
    })
  })

  it('preserves fallback last4/brand when the live PAN is empty', () => {
    expect(
      toPersistedCardDraft(
        {
          number: '',
          holderName: 'Ada Lovelace',
          expiry: '12/30',
          cvv: '',
          installments: 1,
        },
        '1111',
        'visa',
      ),
    ).toEqual({
      holderName: 'Ada Lovelace',
      expiry: '12/30',
      last4: '1111',
      brand: 'visa',
      installments: 1,
    })
  })

  it('prefers a complete valid PAN last4/brand over fallbacks', () => {
    const persisted = toPersistedCardDraft(
      {
        number: '5555555555554444',
        holderName: 'Ada',
        expiry: '12/30',
        cvv: '',
        installments: 1,
      },
      '1111',
      'visa',
    )
    expect(persisted.last4).toBe('4444')
    expect(persisted.brand).toBe('mastercard')
  })

  it('keeps fallback last4/brand while the user is mid-typing an incomplete PAN', () => {
    expect(
      toPersistedCardDraft(
        {
          number: '41111111',
          holderName: 'Ada Lovelace',
          expiry: '12/30',
          cvv: '',
          installments: 1,
        },
        '1111',
        'visa',
      ),
    ).toEqual({
      holderName: 'Ada Lovelace',
      expiry: '12/30',
      last4: '1111',
      brand: 'visa',
      installments: 1,
    })
  })

  it('restores holder/expiry with empty number and CVV', () => {
    expect(
      fromPersistedCardDraft({
        holderName: 'Ada Lovelace',
        expiry: '12/30',
        last4: '1111',
        brand: 'visa',
        installments: 6,
      }),
    ).toEqual({
      number: '',
      holderName: 'Ada Lovelace',
      expiry: '12/30',
      cvv: '',
      installments: 6,
    })
  })

  it('stores null last4/brand when the PAN is incomplete and no fallback', () => {
    expect(
      toPersistedCardDraft({
        number: '411',
        holderName: 'Ada',
        expiry: '',
        cvv: '',
        installments: 1,
      }),
    ).toEqual({
      holderName: 'Ada',
      expiry: '',
      last4: null,
      brand: null,
      installments: 1,
    })
  })
})
