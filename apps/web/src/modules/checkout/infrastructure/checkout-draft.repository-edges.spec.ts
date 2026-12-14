import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { checkoutDraftRepository } from './checkout-draft.repository'

const STORAGE_KEY = 'forma-checkout-draft'

beforeEach(() => sessionStorage.clear())
afterEach(() => {
  sessionStorage.clear()
  vi.restoreAllMocks()
})

function seed(partial: Record<string, unknown>) {
  sessionStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      delivery: {},
      card: {},
      step: 'idle',
      formStep: 'delivery',
      isModalOpen: false,
      ...partial,
    }),
  )
}

describe('checkoutDraftRepository.get — defensive parsing', () => {
  it('returns null on malformed JSON', () => {
    sessionStorage.setItem(STORAGE_KEY, '{nope')
    expect(checkoutDraftRepository.get()).toBeNull()
  })

  it('returns null on storage read failure', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(checkoutDraftRepository.get()).toBeNull()
  })

  it('coerces invalid steps to defaults', () => {
    seed({ step: 'bogus', formStep: 'bogus' })
    const snapshot = checkoutDraftRepository.get()!
    expect(snapshot.step).toBe('idle')
    expect(snapshot.formStep).toBe('delivery')
  })

  it('keeps valid steps as stored', () => {
    seed({ step: 'summary', formStep: 'card', isModalOpen: true })
    const snapshot = checkoutDraftRepository.get()!
    expect(snapshot.step).toBe('summary')
    expect(snapshot.formStep).toBe('card')
    expect(snapshot.isModalOpen).toBe(true)
  })

  it('defaults missing delivery/card sections', () => {
    seed({ delivery: undefined, card: undefined })
    const snapshot = checkoutDraftRepository.get()!
    expect(snapshot.delivery.country).toBe('CO')
    expect(snapshot.card).toEqual({
      holderName: '',
      expiry: '',
      last4: null,
      brand: null,
      installments: 1,
    })
  })

  it('falls back country when empty string', () => {
    seed({ delivery: { country: '' } })
    expect(checkoutDraftRepository.get()?.delivery.country).toBe('CO')
  })

  it('parses installments from string or number, else default', () => {
    seed({ card: { installments: '3' } })
    expect(checkoutDraftRepository.get()?.card.installments).toBe(3)
    seed({ card: { installments: 999 } })
    expect(checkoutDraftRepository.get()?.card.installments).toBe(1)
  })

  it('rejects explicit last4/brand with wrong shapes', () => {
    seed({ card: { last4: '12', brand: 42 } })
    const card = checkoutDraftRepository.get()?.card
    expect(card?.last4).toBeNull()
    expect(card?.brand).toBeNull()
  })

  it('tolerates non-object delivery values', () => {
    seed({ delivery: 'nope' })
    expect(checkoutDraftRepository.get()?.delivery.firstName).toBe('')
  })
})

describe('checkoutDraftRepository save/clear', () => {
  it('survives storage write failure', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    expect(() =>
      checkoutDraftRepository.save({
        delivery: sessionStorage ? ({} as never) : ({} as never),
        card: { holderName: '', expiry: '', last4: null, brand: null, installments: 1 },
        step: 'idle',
        formStep: 'delivery',
        isModalOpen: false,
      }),
    ).not.toThrow()
  })

  it('survives storage remove failure', () => {
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(() => checkoutDraftRepository.clear()).not.toThrow()
  })
})
