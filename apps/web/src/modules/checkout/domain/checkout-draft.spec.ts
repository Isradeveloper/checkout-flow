import { describe, expect, it } from 'vitest'
import { createEmptyCardDraft, toPersistedCardDraft } from './card'
import {
  hasPersistedCheckoutDraftContent,
  shouldClearCheckoutDraft,
} from './checkout-draft'
import { createEmptyDeliveryDraft } from './delivery'

describe('checkout draft domain', () => {
  it('detects persistable delivery or card content', () => {
    expect(
      hasPersistedCheckoutDraftContent(
        createEmptyDeliveryDraft(),
        toPersistedCardDraft(createEmptyCardDraft()),
      ),
    ).toBe(false)

    expect(
      hasPersistedCheckoutDraftContent(
        { ...createEmptyDeliveryDraft(), firstName: 'Ada' },
        toPersistedCardDraft(createEmptyCardDraft()),
      ),
    ).toBe(true)

    expect(
      hasPersistedCheckoutDraftContent(
        createEmptyDeliveryDraft(),
        toPersistedCardDraft({
          ...createEmptyCardDraft(),
          holderName: 'Ada',
        }),
      ),
    ).toBe(true)

    expect(
      hasPersistedCheckoutDraftContent(createEmptyDeliveryDraft(), {
        holderName: '',
        expiry: '',
        last4: '1111',
        brand: null,
        installments: 1,
      }),
    ).toBe(true)
  })

  it('clears only when empty, closed, and idle', () => {
    expect(
      shouldClearCheckoutDraft({
        delivery: createEmptyDeliveryDraft(),
        card: toPersistedCardDraft(createEmptyCardDraft()),
        step: 'idle',
        isModalOpen: false,
      }),
    ).toBe(true)

    expect(
      shouldClearCheckoutDraft({
        delivery: createEmptyDeliveryDraft(),
        card: toPersistedCardDraft(createEmptyCardDraft()),
        step: 'form',
        isModalOpen: true,
      }),
    ).toBe(false)

    expect(
      shouldClearCheckoutDraft({
        delivery: { ...createEmptyDeliveryDraft(), city: 'Bogotá' },
        card: toPersistedCardDraft(createEmptyCardDraft()),
        step: 'idle',
        isModalOpen: false,
      }),
    ).toBe(false)
  })

  it('does not clear when only a restored last4 remains', () => {
    expect(
      shouldClearCheckoutDraft({
        delivery: createEmptyDeliveryDraft(),
        card: { holderName: '', expiry: '', last4: '1111', brand: null, installments: 1 },
        step: 'idle',
        isModalOpen: false,
      }),
    ).toBe(false)
  })
})
