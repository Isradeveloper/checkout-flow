import { mount } from '@vue/test-utils'
import { createStore } from 'vuex'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Cart, CartItem } from '../../domain/cart'
import CartBackLayer from './CartBackLayer.vue'
import CartBackdrop from './CartBackdrop.vue'

function makeStore(opts: {
  cartItems?: CartItem[]
  isOpen?: boolean
  step?: string
  result?: { status: string } | null
  modalOpen?: boolean
  canContinue?: boolean
  stockFor?: number | null
} = {}) {
  const store = createStore({
    modules: {
      cart: {
        namespaced: true,
        state: () => ({
          cart: new Cart(opts.cartItems ?? []),
          isOpen: opts.isOpen ?? false,
        }),
        getters: {
          totalQuantity: (_s: { cart: Cart }) => _s.cart.totalQuantity,
          totalAmount: (_s: { cart: Cart }) => _s.cart.totalAmount,
          stockFor: () => () => opts.stockFor ?? null,
        },
        mutations: { setOpen: vi.fn() },
        actions: {
          open: vi.fn(),
          close: vi.fn(),
          updateQuantity: vi.fn(),
          removeProduct: vi.fn(),
          clear: vi.fn(),
        },
      },
      checkout: {
        namespaced: true,
        state: () => ({
          step: opts.step ?? 'idle',
          result: opts.result ?? null,
          isModalOpen: opts.modalOpen ?? false,
          isSubmittingOrder: false,
          draft: { delivery: {}, card: {} },
          cardLast4: null,
          cardBrand: null,
        }),
        getters: {
          canContinue: () => opts.canContinue ?? false,
          canPay: () => false,
          summaryTotals: () => ({ subtotal: 0, baseFee: 0, deliveryFee: 0, total: 0 }),
        },
        actions: {
          openForm: vi.fn(),
          continueToSummary: vi.fn(),
          leaveSummary: vi.fn(),
        },
      },
    },
  })
  const dispatchSpy = vi.spyOn(store, 'dispatch')
  return { store, dispatchSpy }
}

describe('CartBackLayer', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows the empty state without items', () => {
    const { store } = makeStore()
    const wrapper = mount(CartBackLayer, { global: { plugins: [store] } })
    expect(wrapper.text()).toContain('bag is empty')
    expect(wrapper.text()).toContain('Empty for now')
  })

  it('lists items and dispatches quantity changes', async () => {
    const { store, dispatchSpy } = makeStore({
      cartItems: [new CartItem('uid-1', 'SKU-1', 'Tote', 1000, '/img.png', 2, 5)],
      stockFor: 5,
    })
    const wrapper = mount(CartBackLayer, { global: { plugins: [store] } })
    expect(wrapper.text()).toContain('Tote')
    expect(wrapper.text()).toContain('2 in bag')

    const increase = wrapper.findAll('button').find((b) => b.attributes('aria-label')?.includes('Increase'))
    await increase?.trigger('click')
    expect(dispatchSpy).toHaveBeenCalledWith('cart/updateQuantity', {
      productUid: 'uid-1',
      quantity: 3,
    })

    const decrease = wrapper.findAll('button').find((b) => b.attributes('aria-label')?.includes('Decrease'))
    await decrease?.trigger('click')
    expect(dispatchSpy).toHaveBeenCalledWith('cart/updateQuantity', {
      productUid: 'uid-1',
      quantity: 1,
    })
  })

  it('dispatches remove and clear from the buttons', async () => {
    const { store, dispatchSpy } = makeStore({
      cartItems: [new CartItem('uid-1', 'SKU-1', 'Tote', 1000, '', 1, 5)],
    })
    const wrapper = mount(CartBackLayer, { global: { plugins: [store] } })
    const remove = wrapper.findAll('button').find((b) => b.text().includes('Remove'))
    await remove?.trigger('click')
    expect(dispatchSpy).toHaveBeenCalledWith('cart/removeProduct', 'uid-1')

    const clear = wrapper.findAll('button').find((b) => b.text().includes('Clear bag'))
    await clear?.trigger('click')
    expect(dispatchSpy).toHaveBeenCalledWith('cart/clear')
  })

  it('shows Pay when checkout cannot continue and Review when it can', () => {
    const item = new CartItem('uid-1', 'SKU-1', 'Tote', 1000, '', 1, 5)

    const blocked = mount(CartBackLayer, {
      global: { plugins: [makeStore({ cartItems: [item], canContinue: false }).store] },
    })
    expect(blocked.text()).toContain('Pay with credit card')

    const ready = mount(CartBackLayer, {
      global: { plugins: [makeStore({ cartItems: [item], canContinue: true }).store] },
    })
    expect(ready.text()).toContain('Review order')
    expect(ready.text()).toContain('Edit payment')
  })

  it('shows stock from the live getter over the stored max', () => {
    const item = new CartItem('uid-1', 'SKU-1', 'Tote', 1000, '', 1, 9)
    const wrapper = mount(CartBackLayer, {
      global: { plugins: [makeStore({ cartItems: [item], stockFor: 3 }).store] },
    })
    expect(wrapper.text()).toContain('3 in stock')
  })
})

describe('CartBackdrop', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  })
  afterEach(() => {
    document.documentElement.classList.remove('cart-scroll-lock')
    vi.restoreAllMocks()
  })

  it('renders slots and the cart layer by default', () => {
    const { store } = makeStore()
    const wrapper = mount(CartBackdrop, {
      global: { plugins: [store], stubs: { CartBackLayer: true, CheckoutSummaryBackLayer: true } },
      slots: { default: '<p>Page</p>', navbar: '<p>Nav</p>', overlays: '<p>Overlays</p>' },
    })
    expect(wrapper.text()).toContain('Page')
    expect(wrapper.text()).toContain('Nav')
    expect(wrapper.text()).toContain('Overlays')
  })

  it('locks scroll while the cart is open', () => {
    const { store } = makeStore({ isOpen: true })
    mount(CartBackdrop, {
      global: { plugins: [store], stubs: { CartBackLayer: true } },
    })
    expect(document.documentElement.classList.contains('cart-scroll-lock')).toBe(true)
  })

  it('opens the cart on mount when already on summary', () => {
    const { store, dispatchSpy } = makeStore({ step: 'summary', isOpen: false })
    mount(CartBackdrop, {
      global: { plugins: [store], stubs: { CartBackLayer: true, CheckoutSummaryBackLayer: true } },
    })
    expect(dispatchSpy).toHaveBeenCalledWith('cart/open')
  })

  it('closes on Escape when the cart is open without the modal', async () => {
    const { store, dispatchSpy } = makeStore({ isOpen: true })
    mount(CartBackdrop, {
      global: { plugins: [store], stubs: { CartBackLayer: true } },
    })
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(dispatchSpy).toHaveBeenCalledWith('cart/close')
  })

  it('ignores Escape while the checkout modal is open', () => {
    const { store, dispatchSpy } = makeStore({ isOpen: true, modalOpen: true })
    mount(CartBackdrop, {
      global: { plugins: [store], stubs: { CartBackLayer: true } },
    })
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(dispatchSpy).not.toHaveBeenCalledWith('cart/close')
  })
})
