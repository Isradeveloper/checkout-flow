import type { Module } from 'vuex'
import { toast } from 'vue-sonner'
import type { Product } from '@/modules/products/domain/product'
import { Cart } from './domain/cart'
import {
  addProductToCart,
  clearCart,
  getCart,
  removeProductFromCart,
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
    syncStock({ commit, rootState }) {
      syncCartStock.execute(buildStockMap(rootState)).map((cart) => {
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
