import { ok } from 'neverthrow'
import { createStore } from 'vuex'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Cart, CartItem } from './domain/cart'
import { cartStockUnavailable } from './domain/errors/cart.errors'
import { Product } from '@/modules/products/domain/product'

const {
  addMock,
  updateQtyMock,
  removeMock,
  clearMock,
  syncStockMock,
  syncPricesMock,
  syncCatalogMock,
} = vi.hoisted(() => ({
  addMock: vi.fn(),
  updateQtyMock: vi.fn(),
  removeMock: vi.fn(),
  clearMock: vi.fn(),
  syncStockMock: vi.fn(),
  syncPricesMock: vi.fn(),
  syncCatalogMock: vi.fn(),
}))

vi.mock('./usecases', () => ({
  getCart: { execute: vi.fn(() => ok(new Cart())) },
  addProductToCart: { execute: addMock },
  updateCartItemQuantity: { execute: updateQtyMock },
  removeProductFromCart: { execute: removeMock },
  clearCart: { execute: clearMock },
  syncCartStock: { execute: syncStockMock },
  syncCartPrices: { execute: syncPricesMock },
  syncCartCatalog: { execute: syncCatalogMock },
}))

const { toastSuccessMock, toastErrorMock } = vi.hoisted(() => ({
  toastSuccessMock: vi.fn(),
  toastErrorMock: vi.fn(),
}))

vi.mock('vue-sonner', () => ({
  toast: { success: toastSuccessMock, error: toastErrorMock },
}))

import { cartModule } from './store'

function sampleProduct(uid = 'uid-1', stock = 5, price = 1000): Product {
  return new Product(1, uid, 'SKU-1', 'Tote', 'Desc', price, stock, [])
}

function makeStore(productsItems: Product[] = [], current: Product | null = null) {
  return createStore({
    modules: {
      cart: cartModule,
      products: {
        state: () => ({ items: productsItems, current }),
      },
    },
  })
}

const cartWith = (qty = 2) =>
  new Cart([new CartItem('uid-1', 'SKU-1', 'Tote', 1000, '', qty, 10)])

describe('cart store', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    syncStockMock.mockReturnValue(ok(cartWith()))
    syncPricesMock.mockReturnValue(ok(cartWith()))
    syncCatalogMock.mockReturnValue(ok(cartWith()))
  })

  it('exposes totals through getters', () => {
    const store = makeStore()
    store.commit('cart/setCart', cartWith(3))
    expect(store.getters['cart/totalQuantity']).toBe(3)
    expect(store.getters['cart/totalAmount']).toBe(3000)
  })

  it('stockFor resolves from the list first, then current, else null', () => {
    const listed = sampleProduct('uid-list', 7)
    const current = sampleProduct('uid-current', 9)
    const store = makeStore([listed], current)
    expect(store.getters['cart/stockFor']('uid-list')).toBe(7)
    expect(store.getters['cart/stockFor']('uid-current')).toBe(9)
    expect(store.getters['cart/stockFor']('missing')).toBeNull()
  })

  it('open sets open and dispatches syncStock', async () => {
    const store = makeStore([sampleProduct()])
    await store.dispatch('cart/open')
    expect(store.state.cart.isOpen).toBe(true)
    expect(syncStockMock).toHaveBeenCalled()
  })

  it('close only sets open=false', async () => {
    const store = makeStore()
    store.commit('cart/setOpen', true)
    await store.dispatch('cart/close')
    expect(store.state.cart.isOpen).toBe(false)
    expect(syncStockMock).not.toHaveBeenCalled()
  })

  it('toggle opens and syncs, then closes without syncing', async () => {
    const store = makeStore([sampleProduct()])
    await store.dispatch('cart/toggle')
    expect(store.state.cart.isOpen).toBe(true)
    expect(syncStockMock).toHaveBeenCalledTimes(1)
    await store.dispatch('cart/toggle')
    expect(store.state.cart.isOpen).toBe(false)
    expect(syncStockMock).toHaveBeenCalledTimes(1)
  })

  it('syncFromProducts builds stock+price maps from items and current', async () => {
    const item = sampleProduct('uid-1', 4, 2000)
    const dup = sampleProduct('uid-1', 99, 9999)
    const store = makeStore([item], dup)
    await store.dispatch('cart/syncFromProducts')
    const [stockMap, priceMap] = syncCatalogMock.mock.calls[0] as [Map<string, number>, Map<string, number>]
    expect(stockMap.get('uid-1')).toBe(99)
    expect(priceMap.get('uid-1')).toBe(9999)
  })

  it('syncPrices and syncCatalog forward their payloads', async () => {
    const store = makeStore()
    const prices = new Map([['uid-1', 500]])
    await store.dispatch('cart/syncPrices', prices)
    expect(syncPricesMock).toHaveBeenCalledWith(prices)
    expect(store.state.cart.cart.items[0]?.quantity).toBe(2)

    const stocks = new Map([['uid-1', 3]])
    await store.dispatch('cart/syncCatalog', { priceByUid: prices, stockByUid: stocks })
    expect(syncCatalogMock).toHaveBeenCalledWith(stocks, prices)
  })

  it('addProduct commits the cart and toasts success', async () => {
    addMock.mockReturnValue(ok({ cart: cartWith(1), addedQuantity: 1, productName: 'Tote' }))
    const store = makeStore()
    await store.dispatch('cart/addProduct', { product: sampleProduct(), quantity: 1 })
    expect(store.state.cart.cart.items).toHaveLength(1)
    expect(toastSuccessMock).toHaveBeenCalledWith('Added: Tote ×1')
  })

  it('addProduct toasts the error on failure', async () => {
    addMock.mockReturnValue({ isErr: () => true, error: { message: 'No stock' }, match: (onOk: never, onErr: (e: { message: string }) => void) => onErr({ message: 'No stock' }) })
    const store = makeStore()
    await store.dispatch('cart/addProduct', { product: sampleProduct(), quantity: 1 })
    expect(toastErrorMock).toHaveBeenCalledWith('No stock')
    expect(toastSuccessMock).not.toHaveBeenCalled()
  })

  it('updateQuantity resolves stock from root state', async () => {
    updateQtyMock.mockReturnValue(ok(cartWith(5)))
    const store = makeStore([sampleProduct('uid-1', 8)])
    await store.dispatch('cart/updateQuantity', { productUid: 'uid-1', quantity: 5 })
    expect(updateQtyMock).toHaveBeenCalledWith('uid-1', 5, 8)
    expect(store.state.cart.cart.items[0]?.quantity).toBe(5)
  })

  it('updateQuantity toasts the error on failure', async () => {
    updateQtyMock.mockReturnValue({
      isErr: () => true,
      error: cartStockUnavailable(),
      match: (_ok: never, onErr: (e: { message: string }) => void) => onErr(cartStockUnavailable()),
    })
    const store = makeStore()
    await store.dispatch('cart/updateQuantity', { productUid: 'uid-1', quantity: 2 })
    expect(toastErrorMock).toHaveBeenCalledWith('Could not validate stock for this product')
  })

  it('removeProduct commits and toasts; clear likewise', async () => {
    removeMock.mockReturnValue(ok(new Cart()))
    clearMock.mockReturnValue(ok(new Cart()))
    const store = makeStore()
    store.commit('cart/setCart', cartWith())
    await store.dispatch('cart/removeProduct', 'uid-1')
    expect(toastSuccessMock).toHaveBeenCalledWith('Removed from bag')
    await store.dispatch('cart/clear')
    expect(toastSuccessMock).toHaveBeenCalledWith('Bag cleared')
  })

  it('removeProduct/clear toast errors on failure', async () => {
    const failure = {
      isErr: () => true,
      error: { message: 'boom' },
      match: (_ok: never, onErr: (e: { message: string }) => void) => onErr({ message: 'boom' }),
    }
    removeMock.mockReturnValue(failure)
    clearMock.mockReturnValue(failure)
    const store = makeStore()
    await store.dispatch('cart/removeProduct', 'uid-1')
    await store.dispatch('cart/clear')
    expect(toastErrorMock).toHaveBeenCalledWith('boom')
  })
})
