import { describe, expect, it } from 'vitest'
import { fromPersistedCardDraft, toPersistedCardDraft } from './card'

describe('persisted card draft helpers', () => {
  it('keeps holder/expiry and last4, never the PAN or CVV', () => {
    expect(
      toPersistedCardDraft({
        number: '4111111111111111',
        holderName: 'Ada Lovelace',
        expiry: '12/30',
        cvv: '123',
      }),
    ).toEqual({
      holderName: 'Ada Lovelace',
      expiry: '12/30',
      last4: '1111',
    })
  })

  it('preserves fallback last4 when the live PAN is empty', () => {
    expect(
      toPersistedCardDraft(
        {
          number: '',
          holderName: 'Ada Lovelace',
          expiry: '12/30',
          cvv: '',
        },
        '1111',
      ),
    ).toEqual({
      holderName: 'Ada Lovelace',
      expiry: '12/30',
      last4: '1111',
    })
  })

  it('prefers a complete valid PAN last4 over fallback', () => {
    expect(
      toPersistedCardDraft(
        {
          number: '5555555555554444',
          holderName: 'Ada',
          expiry: '12/30',
          cvv: '',
        },
        '1111',
      ).last4,
    ).toBe('4444')
  })

  it('keeps fallback last4 while the user is mid-typing an incomplete PAN', () => {
    expect(
      toPersistedCardDraft(
        {
          number: '41111111',
          holderName: 'Ada Lovelace',
          expiry: '12/30',
          cvv: '',
        },
        '1111',
      ).last4,
    ).toBe('1111')
  })

  it('restores holder/expiry with empty number and CVV', () => {
    expect(
      fromPersistedCardDraft({
        holderName: 'Ada Lovelace',
        expiry: '12/30',
        last4: '1111',
      }),
    ).toEqual({
      number: '',
      holderName: 'Ada Lovelace',
      expiry: '12/30',
      cvv: '',
    })
  })

  it('stores null last4 when the PAN is incomplete and no fallback', () => {
    expect(
      toPersistedCardDraft({
        number: '411',
        holderName: 'Ada',
        expiry: '',
        cvv: '',
      }).last4,
    ).toBeNull()
  })
})
