import type { Module } from 'vuex'
import type { Product } from './domain/product'
import { getProductByUid, getProducts } from './usecases'

export type ProductsState = {
  items: Product[]
  total: number
  currentPage: number
  pageSize: number
  current: Product | null
  loading: boolean
  error: string | null
}

export const productsModule: Module<ProductsState, unknown> = {
  namespaced: true,

  state: (): ProductsState => ({
    items: [],
    total: 0,
    currentPage: 1,
    pageSize: 10,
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
    setProducts(state, payload: { items: Product[]; total: number }) {
      state.items = payload.items
      state.total = payload.total
    },
    setPagination(state, payload: { page: number; pageSize: number }) {
      state.currentPage = payload.page
      state.pageSize = payload.pageSize
    },
    setCurrent(state, product: Product | null) {
      state.current = product
    },
  },

  actions: {
    async loadAll({ commit, dispatch }, page = 1) {
      commit('setLoading', true)
      commit('setError', null)

      const pageSize = 10

      const result = await getProducts.execute(page, pageSize)

      result.match(
        (data) => {
          commit('setProducts', data)
          commit('setPagination', { page, pageSize })
          dispatch('cart/syncFromProducts', undefined, { root: true })
        },
        (error) => {
          commit('setProducts', { items: [], total: 0 })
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
          dispatch('cart/syncFromProducts', undefined, { root: true })
        },
        (error) => {
          commit('setError', error.message)
        },
      )

      commit('setLoading', false)
    },
  },
}
