import { errAsync, okAsync } from 'neverthrow'
import { createStore } from 'vuex'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Product } from './domain/product'
import { productFetchFailed } from './domain/errors/product.errors'

const { getProductsMock, getByUidMock } = vi.hoisted(() => ({
  getProductsMock: vi.fn(),
  getByUidMock: vi.fn(),
}))

vi.mock('./usecases', () => ({
  getProducts: { execute: getProductsMock },
  getProductByUid: { execute: getByUidMock },
}))

import { productsModule } from './store'

function sampleProduct(uid = 'uid-1', stock = 5, price = 1000): Product {
  return new Product(1, uid, 'SKU-1', 'Tote', 'Desc', price, stock, [])
}

function makeStore() {
  return createStore({
    modules: {
      products: productsModule,
      cart: {
        namespaced: true,
        actions: { syncFromProducts: vi.fn() },
      },
    },
  })
}

describe('products store', () => {
  beforeEach(() => {
    getProductsMock.mockReset()
    getByUidMock.mockReset()
    sessionStorage.clear()
  })

  it('loadAll commits products, pagination and triggers cart sync', async () => {
    const item = sampleProduct()
    getProductsMock.mockReturnValue(okAsync({ items: [item], total: 1 }))
    const store = makeStore()

    await store.dispatch('products/loadAll', 2)

    expect(getProductsMock).toHaveBeenCalledWith(2, 10)
    expect(store.state.products.items).toEqual([item])
    expect(store.state.products.total).toBe(1)
    expect(store.state.products.currentPage).toBe(2)
    expect(store.state.products.loading).toBe(false)
    expect(store.state.products.error).toBeNull()
  })

  it('loadAll defaults to page 1', async () => {
    getProductsMock.mockReturnValue(okAsync({ items: [], total: 0 }))
    const store = makeStore()
    await store.dispatch('products/loadAll')
    expect(getProductsMock).toHaveBeenCalledWith(1, 10)
  })

  it('loadAll clears items and sets the error on failure', async () => {
    getProductsMock.mockReturnValue(errAsync(productFetchFailed()))
    const store = makeStore()
    await store.dispatch('products/loadAll', 1)
    expect(store.state.products.items).toEqual([])
    expect(store.state.products.error).toBe('Could not load products')
    expect(store.state.products.loading).toBe(false)
  })

  it('loadByUid sets current on success', async () => {
    const item = sampleProduct('uid-9')
    getByUidMock.mockReturnValue(okAsync(item))
    const store = makeStore()

    await store.dispatch('products/loadByUid', 'uid-9')

    expect(getByUidMock).toHaveBeenCalledWith('uid-9')
    expect(store.state.products.current?.uid).toBe('uid-9')
    expect(store.state.products.loading).toBe(false)
  })

  it('loadByUid keeps current null and sets the error on failure', async () => {
    getByUidMock.mockReturnValue(errAsync(productFetchFailed()))
    const store = makeStore()
    await store.dispatch('products/loadByUid', 'missing')
    expect(store.state.products.current).toBeNull()
    expect(store.state.products.error).toBeTruthy()
  })

  it('mutations set loading/error/pagination/current', () => {
    const store = makeStore()
    store.commit('products/setLoading', true)
    store.commit('products/setError', 'oops')
    store.commit('products/setPagination', { page: 3, pageSize: 20 })
    const item = sampleProduct()
    store.commit('products/setCurrent', item)
    expect(store.state.products.loading).toBe(true)
    expect(store.state.products.error).toBe('oops')
    expect(store.state.products.currentPage).toBe(3)
    expect(store.state.products.pageSize).toBe(20)
    expect(store.state.products.current).toEqual(item)
  })
})
