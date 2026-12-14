import type { Module } from 'vuex'
import { toast } from 'vue-sonner'
import type { Product } from '@/modules/products/domain/product'
import { Cart } from './domain/cart'
import {
  addProductToCart,
  clearCart,
  getCart,
  removeProductFromCart,
  syncCartCatalog,
  syncCartPrices,
  syncCartStock,
  updateCartItemQuantity,
} from './usecases'

export type CartState = {
  cart: Cart
  isOpen: boolean
}

type RootState = {
  products: {
    items: Product[]
    current: Product | null
  }
}

function resolveProductStock(rootState: RootState, productUid: string): number | null {
  const fromList = rootState.products.items.find((product) => product.uid === productUid)
  if (fromList) return fromList.stock

  if (rootState.products.current?.uid === productUid) {
    return rootState.products.current.stock
  }

  return null
}

function buildStockMap(rootState: RootState): Map<string, number> {
  const stockByUid = new Map<string, number>()

  for (const product of rootState.products.items) {
    stockByUid.set(product.uid, product.stock)
  }

  if (rootState.products.current) {
    stockByUid.set(rootState.products.current.uid, rootState.products.current.stock)
  }

  return stockByUid
}

function buildPriceMap(rootState: RootState): Map<string, number> {
  const priceByUid = new Map<string, number>()

  for (const product of rootState.products.items) {
    priceByUid.set(product.uid, product.price)
  }

  if (rootState.products.current) {
    priceByUid.set(rootState.products.current.uid, rootState.products.current.price)
  }

  return priceByUid
}

export const cartModule: Module<CartState, RootState> = {
  namespaced: true,

  state: (): CartState => ({
    cart: getCart.execute().unwrapOr(new Cart()),
    isOpen: false,
  }),

  getters: {
    totalQuantity: (state) => state.cart.totalQuantity,
    totalAmount: (state) => state.cart.totalAmount,
    stockFor:
      (_state, _getters, rootState) =>
      (productUid: string) =>
        resolveProductStock(rootState, productUid),
  },

  mutations: {
    setCart(state, cart: Cart) {
      state.cart = cart
    },
    setOpen(state, isOpen: boolean) {
      state.isOpen = isOpen
    },
  },

  actions: {
    open({ commit, dispatch }) {
      commit('setOpen', true)
      dispatch('syncStock')
    },
    close({ commit }) {
      commit('setOpen', false)
    },
    toggle({ commit, state, dispatch }) {
      const nextOpen = !state.isOpen
      commit('setOpen', nextOpen)
      if (nextOpen) dispatch('syncStock')
    },
    // Open/toggle path: only stock limits. Prices must not be rebuilt from the
    // in-memory catalog here, or a price just applied from an order conflict
    // (e.g. PRICE_MISMATCH on Review bag) gets reverted to the stale price.
    syncStock({ commit, rootState }) {
      syncCartStock.execute(buildStockMap(rootState)).map((cart) => {
        commit('setCart', cart)
      })
    },
    // Fresh-fetch path (products/loadAll, loadByUid): sync stock and prices
    // from the just-loaded catalog snapshot.
    syncFromProducts({ commit, rootState }) {
      syncCartCatalog.execute(buildStockMap(rootState), buildPriceMap(rootState)).map((cart) => {
        commit('setCart', cart)
      })
    },
    syncPrices({ commit }, priceByUid: ReadonlyMap<string, number>) {
      syncCartPrices.execute(priceByUid).map((cart) => {
        commit('setCart', cart)
      })
    },
    syncCatalog(
      { commit },
      payload: {
        priceByUid: ReadonlyMap<string, number>
        stockByUid: ReadonlyMap<string, number>
      },
    ) {
      syncCartCatalog.execute(payload.stockByUid, payload.priceByUid).map((cart) => {
        commit('setCart', cart)
      })
    },
    addProduct({ commit }, payload: { product: Product; quantity: number }) {
      addProductToCart.execute(payload.product, payload.quantity).match(
        ({ cart, addedQuantity, productName }) => {
          commit('setCart', cart)
          toast.success(`Added: ${productName} ×${addedQuantity}`)
        },
        (error) => {
          toast.error(error.message)
        },
      )
    },
    updateQuantity({ commit, rootState }, payload: { productUid: string; quantity: number }) {
      const stock = resolveProductStock(rootState, payload.productUid)

      updateCartItemQuantity.execute(payload.productUid, payload.quantity, stock).match(
        (cart) => {
          commit('setCart', cart)
        },
        (error) => {
          toast.error(error.message)
        },
      )
    },
    removeProduct({ commit }, productUid: string) {
      removeProductFromCart.execute(productUid).match(
        (cart) => {
          commit('setCart', cart)
          toast.success('Removed from bag')
        },
        (error) => {
          toast.error(error.message)
        },
      )
    },
    clear({ commit }) {
      clearCart.execute().match(
        (cart) => {
          commit('setCart', cart)
          toast.success('Bag cleared')
        },
        (error) => {
          toast.error(error.message)
        },
      )
    },
  },
}
