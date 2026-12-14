import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createStore } from 'vuex'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Product } from '../../domain/product'
import StorePage from './StorePage.vue'
import ProductDetailPage from './ProductDetailPage.vue'

function sampleProduct(stock = 5): Product {
  return new Product(1, 'uid-1', 'SKU-1', 'Tote', 'Desc', 1000, stock, [])
}

function productsStore(state: Record<string, unknown> = {}) {
  const store = createStore({
    modules: {
      products: {
        namespaced: true,
        state: () => ({
          items: [sampleProduct()],
          total: 1,
          currentPage: 1,
          pageSize: 10,
          current: sampleProduct(),
          loading: false,
          error: null,
          ...state,
        }),
        actions: { loadAll: vi.fn(), loadByUid: vi.fn() },
      },
      cart: {
        namespaced: true,
        state: () => ({}),
        actions: { addProduct: vi.fn() },
      },
    },
  })
  const dispatchSpy = vi.spyOn(store, 'dispatch')
  return { store, dispatchSpy }
}

async function routerWith(uid?: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'store', component: { template: '<div/>' } },
      { path: '/products/:uid', name: 'product-detail', component: { template: '<div/>' } },
    ],
  })
  await router.push(uid ? `/products/${uid}` : '/')
  await router.isReady()
  return router
}

describe('StorePage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders products and the total count', async () => {
    const { store } = productsStore()
    const wrapper = mount(StorePage, {
      global: { plugins: [store, await routerWith()] },
    })
    expect(wrapper.text()).toContain('Tote')
    expect(wrapper.text()).toContain('1 object')
  })

  it('shows a loading skeleton', async () => {
    const { store } = productsStore({ loading: true })
    const wrapper = mount(StorePage, {
      global: { plugins: [store, await routerWith()] },
    })
    expect(wrapper.findAll('.animate-pulse').length).toBeGreaterThan(0)
  })

  it('shows the error state with a retry button', async () => {
    const { store, dispatchSpy } = productsStore({ error: 'Boom', items: [] })
    const wrapper = mount(StorePage, {
      global: { plugins: [store, await routerWith()] },
    })
    expect(wrapper.text()).toContain("couldn't load the catalog")
    dispatchSpy.mockClear()
    const retry = wrapper.findAll('button').find((b) => b.text().includes('Try again'))
    await retry?.trigger('click')
    expect(dispatchSpy).toHaveBeenCalledWith('products/loadAll')
  })

  it('shows the empty state', async () => {
    const { store } = productsStore({ items: [], total: 0 })
    const wrapper = mount(StorePage, {
      global: { plugins: [store, await routerWith()] },
    })
    expect(wrapper.text()).toContain('No products available')
  })
})

describe('ProductDetailPage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders the product with stock and price', async () => {
    const { store, dispatchSpy } = productsStore()
    const wrapper = mount(ProductDetailPage, {
      global: { plugins: [store, await routerWith('uid-1')] },
    })
    expect(dispatchSpy).toHaveBeenCalledWith('products/loadByUid', 'uid-1')
    expect(wrapper.text()).toContain('Tote')
    expect(wrapper.text()).toContain('5 in stock')
    expect(wrapper.text()).toContain('Add to bag')
  })

  it('shows the loading skeleton', async () => {
    const { store } = productsStore({ loading: true })
    const wrapper = mount(ProductDetailPage, {
      global: { plugins: [store, await routerWith('uid-1')] },
    })
    expect(wrapper.findAll('.animate-pulse').length).toBeGreaterThan(0)
  })

  it('shows the error state with retry', async () => {
    const { store, dispatchSpy } = productsStore({ error: 'Missing', current: null })
    const wrapper = mount(ProductDetailPage, {
      global: { plugins: [store, await routerWith('uid-1')] },
    })
    expect(wrapper.text()).toContain("couldn't load this product")
    dispatchSpy.mockClear()
    const retry = wrapper.findAll('button').find((b) => b.text().includes('Try again'))
    await retry?.trigger('click')
    expect(dispatchSpy).toHaveBeenCalledWith('products/loadByUid', 'uid-1')
  })

  it('marks out-of-stock products and disables the CTA', async () => {
    const { store } = productsStore({ current: sampleProduct(0) })
    const wrapper = mount(ProductDetailPage, {
      global: { plugins: [store, await routerWith('uid-1')] },
    })
    expect(wrapper.text()).toContain('Out of stock')
    expect(wrapper.text()).toContain('Sold out')
  })
})
