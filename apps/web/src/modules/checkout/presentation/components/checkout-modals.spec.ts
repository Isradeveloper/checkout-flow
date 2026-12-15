import { mount } from '@vue/test-utils'
import { createStore } from 'vuex'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createEmptyCardDraft } from '../../domain/card'
import { createEmptyDeliveryDraft } from '../../domain/delivery'
import CheckoutPaymentModal from './CheckoutPaymentModal.vue'
import CheckoutResultModal from './CheckoutResultModal.vue'
import CheckoutOrderConflictModal from './CheckoutOrderConflictModal.vue'

function checkoutStore(state: Record<string, unknown> = {}, getters: Record<string, unknown> = {}) {
  const store = createStore({
    modules: {
      checkout: {
        namespaced: true,
        state: () => ({
          step: 'idle',
          formStep: 'delivery',
          isModalOpen: false,
          result: null,
          orderConflictIssues: null,
          isTokenizingCard: false,
          isSubmittingOrder: false,
          draft: {
            card: { ...createEmptyCardDraft() },
            delivery: { ...createEmptyDeliveryDraft() },
          },
          cardLast4: null,
          cardBrand: null,
          cardErrors: {},
          deliveryErrors: {},
          acceptanceTerms: null,
          acceptance: { endUserPolicy: false, personalDataAuth: false },
          isLoadingAcceptance: false,
          acceptanceError: null,
          ...state,
        }),
        getters: {
          canAdvanceFormStep: () => true,
          canContinue: () => false,
          canPay: () => false,
          summaryTotals: () => ({ subtotal: 1000, baseFee: 0, deliveryFee: 0, total: 1000 }),
          ...getters,
        },
        mutations: {
          setStep: (s: { step: string }, step: string) => {
            s.step = step
          },
          setModalOpen: (s: { isModalOpen: boolean }, open: boolean) => {
            s.isModalOpen = open
          },
          setResult: (s: { result: unknown }, result: unknown) => {
            s.result = result
          },
          setOrderConflictIssues: (s: { orderConflictIssues: unknown }, issues: unknown) => {
            s.orderConflictIssues = issues
          },
        },
        actions: {
          closeModal: vi.fn(),
          nextFormStep: vi.fn(),
          previousFormStep: vi.fn(),
          continueToSummary: vi.fn(),
          requestPay: vi.fn(),
          retryAfterDecline: vi.fn(),
          backToShop: vi.fn(),
          dismissResult: vi.fn(),
          dismissOrderConflict: vi.fn(),
          reviewBagAfterConflict: vi.fn(),
          updateCard: vi.fn(),
          updateDelivery: vi.fn(),
        },
      },
      cart: {
        namespaced: true,
        state: () => ({ cart: { items: [], totalAmount: 1000, totalQuantity: 0 }, isOpen: false }),
        getters: { totalAmount: () => 1000, totalQuantity: () => 0 },
        actions: { open: vi.fn(), close: vi.fn() },
      },
    },
  })
  return { store }
}

async function bodyTextAfterTick() {
  await new Promise((resolve) => setTimeout(resolve, 0))
  return document.body.textContent ?? ''
}

describe('CheckoutPaymentModal', () => {
  beforeEach(() => vi.clearAllMocks())

  it('describes step 1 when opened on delivery', async () => {
    const { store } = checkoutStore()
    const wrapper = mount(CheckoutPaymentModal, {
      attachTo: document.body,
      global: { plugins: [store] },
    })
    store.commit('checkout/setModalOpen', true)
    await wrapper.vm.$nextTick()
    expect(await bodyTextAfterTick()).toContain('Step 1 of 2')
    wrapper.unmount()
  })

  it('describes step 2 on the card step', async () => {
    const { store } = checkoutStore({ formStep: 'card' })
    const wrapper = mount(CheckoutPaymentModal, {
      attachTo: document.body,
      global: { plugins: [store] },
    })
    store.commit('checkout/setModalOpen', true)
    await wrapper.vm.$nextTick()
    expect(await bodyTextAfterTick()).toContain('Step 2 of 2')
    wrapper.unmount()
  })

  it('shows the validating notice, hides the close button and disables cancel while tokenizing', async () => {
    const { store } = checkoutStore({ formStep: 'card', isTokenizingCard: true })
    const wrapper = mount(CheckoutPaymentModal, {
      attachTo: document.body,
      global: { plugins: [store] },
    })
    store.commit('checkout/setModalOpen', true)
    await wrapper.vm.$nextTick()

    const text = await bodyTextAfterTick()
    expect(text).toContain("Validating your card, please don't close this window…")
    // The X close button must not be rendered while tokenizing.
    expect(document.body.querySelector('[data-slot="dialog-close"]')).toBeNull()

    const backButton = Array.from(document.body.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === 'Back',
    )
    expect(backButton).toBeDefined()
    expect((backButton as HTMLButtonElement).disabled).toBe(true)

    wrapper.unmount()
  })
})

describe('CheckoutResultModal', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows the processing state', async () => {
    const { store } = checkoutStore()
    const wrapper = mount(CheckoutResultModal, {
      attachTo: document.body,
      global: { plugins: [store] },
    })
    store.commit('checkout/setStep', 'processing')
    await wrapper.vm.$nextTick()
    expect(await bodyTextAfterTick()).toContain('Processing payment')
    wrapper.unmount()
  })

  it('shows an approved result with the order number', async () => {
    const { store } = checkoutStore()
    const wrapper = mount(CheckoutResultModal, {
      attachTo: document.body,
      global: { plugins: [store] },
    })
    store.commit('checkout/setResult', {
      status: 'APPROVED',
      transactionNumber: 'tx-1',
      orderNumber: 'ORD-9',
      message: 'Payment approved',
    })
    store.commit('checkout/setStep', 'result')
    await wrapper.vm.$nextTick()
    expect(await bodyTextAfterTick()).toContain('Payment successful')
    expect(await bodyTextAfterTick()).toContain('ORD-9')
    wrapper.unmount()
  })

  it('shows a declined result with a retry action', async () => {
    const { store } = checkoutStore()
    const wrapper = mount(CheckoutResultModal, {
      attachTo: document.body,
      global: { plugins: [store] },
    })
    store.commit('checkout/setResult', {
      status: 'DECLINED',
      transactionNumber: 'tx-2',
      orderNumber: null,
      message: 'Payment declined',
    })
    store.commit('checkout/setStep', 'result')
    await wrapper.vm.$nextTick()
    const text = await bodyTextAfterTick()
    expect(text).toContain('Payment declined')
    expect(text).toContain('Try again')
    wrapper.unmount()
  })
})

describe('CheckoutOrderConflictModal', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows labeled messages per issue code', async () => {
    const { store } = checkoutStore()
    const wrapper = mount(CheckoutOrderConflictModal, {
      attachTo: document.body,
      global: { plugins: [store] },
    })
    store.commit('checkout/setOrderConflictIssues', [
      { code: 'PRICE_MISMATCH', message: 'Price changed', productName: 'Tote', productUid: 'uid-1' },
      { code: 'INSUFFICIENT_STOCK', message: 'Only 1 left', productUid: 'uid-2' },
      { code: 'PRODUCT_NOT_FOUND', message: 'Gone', productUid: 'uid-3' },
      { code: 'OTHER', message: 'Something', productUid: 'uid-4' },
    ])
    await wrapper.vm.$nextTick()
    const text = await bodyTextAfterTick()
    expect(text).toContain('Price changed')
    expect(text).toContain('Low stock')
    expect(text).toContain('Unavailable')
    expect(text).toContain('Update needed')
    wrapper.unmount()
  })

  it('falls back to the message when there is no product name', async () => {
    const { store } = checkoutStore()
    const wrapper = mount(CheckoutOrderConflictModal, {
      attachTo: document.body,
      global: { plugins: [store] },
    })
    store.commit('checkout/setOrderConflictIssues', [
      { code: 'X', message: 'Fallback msg', productUid: 'u' },
    ])
    await wrapper.vm.$nextTick()
    expect(await bodyTextAfterTick()).toContain('Fallback msg')
    wrapper.unmount()
  })
})
