import { mount } from '@vue/test-utils'
import { createStore } from 'vuex'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CheckoutSummaryAcceptance from './CheckoutSummaryAcceptance.vue'

function makeStore(state: Record<string, unknown> = {}) {
  const store = createStore({
    modules: {
      checkout: {
        namespaced: true,
        state: () => ({
          acceptanceTerms: null,
          acceptance: { endUserPolicy: false, personalDataAuth: false },
          isLoadingAcceptance: false,
          acceptanceError: null,
          ...state,
        }),
        actions: { loadAcceptanceTerms: vi.fn(), setTermAccepted: vi.fn() },
      },
    },
  })
  const dispatchSpy = vi.spyOn(store, 'dispatch')
  return { store, dispatchSpy }
}

const TERMS = {
  endUserPolicy: { acceptanceToken: 'a', permalink: 'https://external-gateway.example/policy.pdf' },
  personalDataAuth: { acceptanceToken: 'b', permalink: 'https://external-gateway.example/auth.pdf' },
  fetchedAt: 0,
}

describe('CheckoutSummaryAcceptance', () => {
  beforeEach(() => vi.clearAllMocks())

  it('loads terms on mount and shows the loading state', async () => {
    const { store, dispatchSpy } = makeStore({ isLoadingAcceptance: true })
    const wrapper = mount(CheckoutSummaryAcceptance, { global: { plugins: [store] } })
    expect(dispatchSpy).toHaveBeenCalledWith('checkout/loadAcceptanceTerms')
    expect(wrapper.text()).toContain('Loading payment terms')
  })

  it('shows the unavailable message with a retry button', async () => {
    const { store, dispatchSpy } = makeStore({ acceptanceError: 'Terms down' })
    const wrapper = mount(CheckoutSummaryAcceptance, { global: { plugins: [store] } })
    expect(wrapper.text()).toContain('Terms down')
    dispatchSpy.mockClear()
    const retry = wrapper.findAll('button').find((b) => b.text().includes('Try again'))
    await retry?.trigger('click')
    expect(dispatchSpy).toHaveBeenCalledWith('checkout/loadAcceptanceTerms')
  })

  it('renders both consent checkboxes with the term links', () => {
    const { store } = makeStore({ acceptanceTerms: TERMS })
    const wrapper = mount(CheckoutSummaryAcceptance, { global: { plugins: [store] } })
    expect(wrapper.text()).toContain('end-user policy')
    expect(wrapper.text()).toContain('personal data authorization')
    const links = wrapper.findAll('a').map((a) => a.attributes('href'))
    expect(links).toContain('https://external-gateway.example/policy.pdf')
    expect(links).toContain('https://external-gateway.example/auth.pdf')
  })
})
