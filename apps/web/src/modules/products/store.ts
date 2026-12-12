import type { Module } from 'vuex'
import type { Product } from './domain/product'
import { getProductByUid, getProducts } from './usecases'

export type ProductsState = {
  items: Product[]
  current: Product | null
  loading: boolean
  error: string | null
}

export const productsModule: Module<ProductsState, unknown> = {
  namespaced: true,

  state: (): ProductsState => ({
    items: [],
    current: null,
    loading: false,
    error: null,
  }),

  mutations: {
    setLoading(state, loading: boolean) {
      state.loading = loading
    },
    setError(state, error: string | null) {
      state.error = error
    },
    setItems(state, items: Product[]) {
      state.items = items
    },
    setCurrent(state, product: Product | null) {
      state.current = product
    },
  },

  actions: {
    async loadAll({ commit, dispatch }) {
      commit('setLoading', true)
      commit('setError', null)

      const result = await getProducts.execute()

      result.match(
        (items) => {
          commit('setItems', items)
          dispatch('cart/syncStock', undefined, { root: true })
        },
        (error) => {
          commit('setItems', [])
          commit('setError', error.message)
        },
      )

      commit('setLoading', false)
    },

    async loadByUid({ commit, dispatch }, uid: string) {
      commit('setLoading', true)
      commit('setError', null)
      commit('setCurrent', null)

      const result = await getProductByUid.execute(uid)

      result.match(
        (product) => {
          commit('setCurrent', product)
          dispatch('cart/syncStock', undefined, { root: true })
        },
        (error) => {
          commit('setError', error.message)
        },
      )

      commit('setLoading', false)
    },
  },
}
