import { mount } from '@vue/test-utils'
import { createStore } from 'vuex'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Cart, CartItem } from '@/modules/cart/domain/cart'
import { createEmptyCardDraft } from '../../domain/card'
import { createEmptyDeliveryDraft } from '../../domain/delivery'
import CheckoutSummaryBackLayer from './CheckoutSummaryBackLayer.vue'
import CheckoutSummaryTotalsFooter from './CheckoutSummaryTotalsFooter.vue'

function makeStore(opts: { canPay?: boolean; items?: CartItem[]; submitting?: boolean } = {}) {
  const store = createStore({
    modules: {
      cart: {
        namespaced: true,
        state: () => ({
          cart: new Cart(opts.items ?? [new CartItem('uid-1', 'SKU-1', 'Tote', 1000, '', 2, 10)]),
          isOpen: true,
        }),
        actions: { close: vi.fn(), open: vi.fn() },
      },
      checkout: {
        namespaced: true,
        state: () => ({
          draft: {
            delivery: {
              ...createEmptyDeliveryDraft(),
              firstName: 'Ada',
              lastName: 'Lovelace',
              country: 'CO',
            },
            card: { ...createEmptyCardDraft(), holderName: 'Ada Lovelace' },
          },
          cardLast4: '1111',
          cardBrand: 'visa',
          isSubmittingOrder: opts.submitting ?? false,
          acceptanceTerms: null,
          acceptance: { endUserPolicy: false, personalDataAuth: false },
          isLoadingAcceptance: false,
          acceptanceError: null,
        }),
        getters: {
          canPay: () => opts.canPay ?? true,
          summaryTotals: () => ({ subtotal: 2000, baseFee: 100, deliveryFee: 300, total: 2400 }),
        },
        actions: {
          leaveSummary: vi.fn(),
          editCheckout: vi.fn(),
          backToBag: vi.fn(),
          requestPay: vi.fn(),
          loadAcceptanceTerms: vi.fn(),
          setTermAccepted: vi.fn(),
          dismissOrderConflict: vi.fn(),
          reviewBagAfterConflict: vi.fn(),
        },
      },
    },
  })
  const dispatchSpy = vi.spyOn(store, 'dispatch')
  return { store, dispatchSpy }
}

describe('CheckoutSummaryBackLayer', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders the summary sections and totals', () => {
    const { store } = makeStore()
    const wrapper = mount(CheckoutSummaryBackLayer, { global: { plugins: [store] } })
    expect(wrapper.text()).toContain('ORDER SUMMARY')
    expect(wrapper.text()).toContain('DELIVERY')
    expect(wrapper.text()).toContain('PAYMENT')
    expect(wrapper.text()).toContain('YOUR BAG')
    expect(wrapper.text()).toContain('Tote')
  })

  it('close dispatches leaveSummary + cart close', async () => {
    const { store, dispatchSpy } = makeStore()
    const wrapper = mount(CheckoutSummaryBackLayer, { global: { plugins: [store] } })
    const close = wrapper.findAll('button').find((b) => b.text().includes('Close'))
    await close?.trigger('click')
    expect(dispatchSpy).toHaveBeenCalledWith('checkout/leaveSummary')
    expect(dispatchSpy).toHaveBeenCalledWith('cart/close')
  })

  it('Change buttons dispatch editCheckout/backToBag', async () => {
    const { store, dispatchSpy } = makeStore()
    const wrapper = mount(CheckoutSummaryBackLayer, { global: { plugins: [store] } })
    const changes = wrapper.findAll('button').filter((b) => b.text() === 'Change')
    for (const btn of changes) await btn.trigger('click')
    expect(dispatchSpy).toHaveBeenCalledWith('checkout/editCheckout', 'delivery')
    expect(dispatchSpy).toHaveBeenCalledWith('checkout/editCheckout', 'card')
    expect(dispatchSpy).toHaveBeenCalledWith('checkout/backToBag')
  })

  it('Pay button dispatches requestPay', async () => {
    const { store, dispatchSpy } = makeStore()
    const wrapper = mount(CheckoutSummaryBackLayer, { global: { plugins: [store] } })
    const pay = wrapper.findAll('button').find((b) => b.text().trim() === 'Pay')
    await pay?.trigger('click')
    expect(dispatchSpy).toHaveBeenCalledWith('checkout/requestPay')
  })
})

describe('CheckoutSummaryTotalsFooter', () => {
  const totals = { subtotal: 2000, baseFee: 100, deliveryFee: 300, total: 2400 }

  it('shows totals and the pay hint when cannot pay', () => {
    const { store } = makeStore({ canPay: false })
    const wrapper = mount(CheckoutSummaryTotalsFooter, {
      props: { totals, canPay: false, payDisabled: true },
      global: { plugins: [store] },
    })
    expect(wrapper.text()).toContain('Subtotal')
    expect(wrapper.text()).toContain('Base fee')
    expect(wrapper.text()).toContain('Delivery fee')
    expect(wrapper.text()).toContain('Complete delivery')
    const pay = wrapper.findAll('button').find((b) => b.text().includes('Pay'))
    expect(pay?.attributes('disabled')).toBeDefined()
  })

  it('shows the submitting state and does not emit pay while disabled', async () => {
    const { store } = makeStore()
    const wrapper = mount(CheckoutSummaryTotalsFooter, {
      props: { totals, canPay: true, payDisabled: false, isSubmitting: true },
      global: { plugins: [store] },
    })
    expect(wrapper.text()).toContain('Preparing')
    const pay = wrapper.findAll('button').find((b) => b.text().includes('Preparing'))
    expect(pay?.attributes('disabled')).toBeDefined()
    await pay?.trigger('click')
    expect(wrapper.emitted('pay')).toBeUndefined()
  })

  it('emits pay when enabled', async () => {
    const { store } = makeStore()
    const wrapper = mount(CheckoutSummaryTotalsFooter, {
      props: { totals, canPay: true, payDisabled: false },
      global: { plugins: [store] },
    })
    const pay = wrapper.findAll('button').find((b) => b.text().trim() === 'Pay')
    await pay?.trigger('click')
    expect(wrapper.emitted('pay')).toHaveLength(1)
  })
})
