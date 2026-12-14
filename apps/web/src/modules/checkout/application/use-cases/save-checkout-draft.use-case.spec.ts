import { describe, expect, it, vi } from 'vitest'
import { createEmptyCardDraft } from '../../domain/card'
import { createEmptyDeliveryDraft } from '../../domain/delivery'
import type { CheckoutDraftRepositoryPort } from '../ports/persistence/checkout-draft.repository.port'
import { SaveCheckoutDraftUseCase } from './save-checkout-draft.use-case'

function createRepo(): CheckoutDraftRepositoryPort {
  return {
    get: vi.fn(() => null),
    save: vi.fn(),
    clear: vi.fn(),
  }
}

describe('SaveCheckoutDraftUseCase', () => {
  it('persists delivery + card metadata without PAN or CVV', () => {
    const repo = createRepo()
    const useCase = new SaveCheckoutDraftUseCase(repo)

    useCase.execute({
      delivery: {
        ...createEmptyDeliveryDraft(),
        firstName: 'Ada',
        lastName: 'Lovelace',
        email: 'ada@example.com',
        phone: '+57 3001234567',
        address: 'Calle 1',
        city: 'Bogotá',
      },
      card: {
        number: '4111111111111111',
        holderName: 'Ada Lovelace',
        expiry: '12/30',
        cvv: '123',
        installments: 3,
      },
      cardLast4: null,
      cardBrand: null,
      step: 'form',
      formStep: 'card',
      isModalOpen: true,
    })

    expect(repo.save).toHaveBeenCalledWith({
      delivery: expect.objectContaining({ firstName: 'Ada', city: 'Bogotá' }),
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
    expect(repo.clear).not.toHaveBeenCalled()
  })

  it('keeps restored last4/brand when the live PAN is empty', () => {
    const repo = createRepo()
    const useCase = new SaveCheckoutDraftUseCase(repo)

    useCase.execute({
      delivery: createEmptyDeliveryDraft(),
      card: {
        ...createEmptyCardDraft(),
        holderName: 'Ada Lovelace',
        expiry: '12/30',
      },
      cardLast4: '1111',
      cardBrand: 'visa',
      step: 'idle',
      formStep: 'card',
      isModalOpen: false,
    })

    expect(repo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        card: {
          holderName: 'Ada Lovelace',
          expiry: '12/30',
          last4: '1111',
          brand: 'visa',
          installments: 1,
        },
      }),
    )
    expect(repo.clear).not.toHaveBeenCalled()
  })

  it('clears storage when draft is empty and checkout is idle', () => {
    const repo = createRepo()
    const useCase = new SaveCheckoutDraftUseCase(repo)

    useCase.execute({
      delivery: createEmptyDeliveryDraft(),
      card: createEmptyCardDraft(),
      cardLast4: null,
      cardBrand: null,
      step: 'idle',
      formStep: 'delivery',
      isModalOpen: false,
    })

    expect(repo.clear).toHaveBeenCalled()
    expect(repo.save).not.toHaveBeenCalled()
  })

  it('keeps an open empty modal snapshot so refresh can reopen form', () => {
    const repo = createRepo()
    const useCase = new SaveCheckoutDraftUseCase(repo)

    useCase.execute({
      delivery: createEmptyDeliveryDraft(),
      card: createEmptyCardDraft(),
      cardLast4: null,
      cardBrand: null,
      step: 'form',
      formStep: 'delivery',
      isModalOpen: true,
    })

    expect(repo.save).toHaveBeenCalled()
    expect(repo.clear).not.toHaveBeenCalled()
  })
})
