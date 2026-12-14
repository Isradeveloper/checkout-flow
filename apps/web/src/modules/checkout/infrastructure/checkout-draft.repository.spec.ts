import { afterEach, describe, expect, it } from 'vitest'
import { checkoutDraftRepository } from './checkout-draft.repository'

const STORAGE_KEY = 'forma-checkout-draft'

afterEach(() => {
  sessionStorage.removeItem(STORAGE_KEY)
})

describe('checkoutDraftRepository', () => {
  it('returns null when nothing is stored', () => {
    expect(checkoutDraftRepository.get()).toBeNull()
  })

  it('round-trips metadata without PAN or CVV', () => {
    checkoutDraftRepository.save({
      delivery: {
        firstName: 'Ada',
        lastName: 'Lovelace',
        email: 'ada@example.com',
        phone: '+57 3001234567',
        identificationTypeCode: 'CC',
        identificationNumber: '1234567890',
        address: 'Calle 1',
        city: 'Bogotá',
        state: null,
        zip: null,
        country: 'CO',
      },
      card: {
        holderName: 'Ada Lovelace',
        expiry: '12/30',
        last4: '1111',
        brand: 'visa',
        installments: 3,
      },
      step: 'form',
      formStep: 'card',
      isModalOpen: true,
    })

    const raw = sessionStorage.getItem(STORAGE_KEY)
    expect(raw).toBeTruthy()
    expect(raw).not.toContain('cvv')
    expect(raw).not.toContain('4111111111111111')
    expect(JSON.parse(raw!)).not.toHaveProperty('card.number')

    expect(checkoutDraftRepository.get()).toEqual({
      delivery: {
        firstName: 'Ada',
        lastName: 'Lovelace',
        email: 'ada@example.com',
        phone: '+57 3001234567',
        identificationTypeCode: 'CC',
        identificationNumber: '1234567890',
        address: 'Calle 1',
        city: 'Bogotá',
        state: null,
        zip: null,
        country: 'CO',
      },
      card: {
        holderName: 'Ada Lovelace',
        expiry: '12/30',
        last4: '1111',
        brand: 'visa',
        installments: 3,
      },
      step: 'form',
      formStep: 'card',
      isModalOpen: true,
    })
  })

  it('migrates legacy masked number snapshots to last4 and scrubs storage', () => {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        delivery: {
          firstName: 'Ada',
          lastName: '',
          email: '',
          phone: '',
          address: '',
          city: '',
          state: null,
          zip: null,
          country: null,
        },
        card: {
          number: '**** **** **** 1111',
          holderName: 'Ada Lovelace',
          expiry: '12/30',
        },
        step: 'form',
        formStep: 'card',
        isModalOpen: false,
      }),
    )

    expect(checkoutDraftRepository.get()?.card).toEqual({
      holderName: 'Ada Lovelace',
      expiry: '12/30',
      last4: '1111',
      brand: null,
      installments: 1,
    })

    const scrubbed = JSON.parse(sessionStorage.getItem(STORAGE_KEY)!)
    expect(scrubbed.card).toEqual({
      holderName: 'Ada Lovelace',
      expiry: '12/30',
      last4: '1111',
      brand: null,
      installments: 1,
    })
    expect(scrubbed.card).not.toHaveProperty('number')
  })

  it('clears the stored draft', () => {
    checkoutDraftRepository.save({
      delivery: {
        firstName: 'Ada',
        lastName: '',
        email: '',
        phone: '',
        identificationTypeCode: '',
        identificationNumber: '',
        address: '',
        city: '',
        state: null,
        zip: null,
        country: 'CO',
      },
      card: {
        holderName: '',
        expiry: '',
        last4: null,
        brand: null,
        installments: 1,
      },
      step: 'idle',
      formStep: 'delivery',
      isModalOpen: false,
    })

    checkoutDraftRepository.clear()
    expect(checkoutDraftRepository.get()).toBeNull()
  })
})
