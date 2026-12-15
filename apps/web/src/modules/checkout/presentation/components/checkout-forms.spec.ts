import { mount } from '@vue/test-utils'
import { createStore } from 'vuex'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createEmptyCardDraft } from '../../domain/card'
import { createEmptyDeliveryDraft } from '../../domain/delivery'
import CheckoutCardForm from './CheckoutCardForm.vue'
import CheckoutDeliveryForm from './CheckoutDeliveryForm.vue'

function checkoutStore(state: Record<string, unknown> = {}) {
  const store = createStore({
    modules: {
      checkout: {
        namespaced: true,
        state: () => ({
          draft: {
            card: { ...createEmptyCardDraft() },
            delivery: { ...createEmptyDeliveryDraft() },
          },
          cardLast4: null,
          cardBrand: null,
          cardErrors: {},
          deliveryErrors: {},
          ...state,
        }),
        actions: { updateCard: vi.fn(), updateDelivery: vi.fn() },
      },
    },
  })
  const dispatchSpy = vi.spyOn(store, 'dispatch')
  return { store, dispatchSpy }
}

describe('CheckoutCardForm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders the previous-card hint when a last4 exists', () => {
    const { store } = checkoutStore({ cardLast4: '1111' })
    const wrapper = mount(CheckoutCardForm, { global: { plugins: [store] } })
    expect(wrapper.text()).toContain('Previously ending in 1111')
  })

  it('asks the user to re-enter the card after a reload (empty PAN/CVV with a restored last4)', () => {
    const { store } = checkoutStore({ cardLast4: '1111' })
    const wrapper = mount(CheckoutCardForm, { global: { plugins: [store] } })
    expect(wrapper.text()).toContain('For your security, please re-enter your card.')
  })

  it('disables every card field while tokenizing', () => {
    const { store } = checkoutStore({ isTokenizingCard: true })
    const wrapper = mount(CheckoutCardForm, { global: { plugins: [store] } })

    expect((wrapper.find('#card-number').element as HTMLInputElement).disabled).toBe(true)
    expect((wrapper.find('#card-holderName').element as HTMLInputElement).disabled).toBe(true)
    expect((wrapper.find('#card-expiry').element as HTMLInputElement).disabled).toBe(true)
    expect((wrapper.find('#card-cvv').element as HTMLInputElement).disabled).toBe(true)
    expect((wrapper.find('#card-installments').element as HTMLButtonElement).disabled).toBe(true)
  })

  it('hides the hint without a last4', () => {
    const { store } = checkoutStore()
    const wrapper = mount(CheckoutCardForm, { global: { plugins: [store] } })
    expect(wrapper.text()).not.toContain('Previously ending in')
  })

  it('normalizes number/cvv input to digits before dispatching', async () => {
    const { store, dispatchSpy } = checkoutStore()
    const wrapper = mount(CheckoutCardForm, { global: { plugins: [store] } })
    await wrapper.find('#card-number').setValue('4111-1111')
    expect(dispatchSpy).toHaveBeenCalledWith(
      'checkout/updateCard',
      expect.objectContaining({ number: '41111111' }),
    )
  })

  it('formats expiry input before dispatching', async () => {
    const { store, dispatchSpy } = checkoutStore()
    const wrapper = mount(CheckoutCardForm, { global: { plugins: [store] } })
    await wrapper.find('#card-expiry').setValue('1235')
    expect(dispatchSpy).toHaveBeenCalledWith(
      'checkout/updateCard',
      expect.objectContaining({ expiry: '12/35' }),
    )
  })

  it('shows the field error after blur (touched)', async () => {
    const { store } = checkoutStore({ cardErrors: { number: 'Invalid card' } })
    const wrapper = mount(CheckoutCardForm, { global: { plugins: [store] } })
    expect(wrapper.text()).not.toContain('Invalid card')
    await wrapper.find('#card-number').trigger('blur')
    expect(wrapper.text()).toContain('Invalid card')
  })
})

describe('CheckoutDeliveryForm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('dispatches delivery updates', async () => {
    const { store, dispatchSpy } = checkoutStore()
    const wrapper = mount(CheckoutDeliveryForm, { global: { plugins: [store] } })
    await wrapper.find('#delivery-firstName').setValue('Ada')
    expect(dispatchSpy).toHaveBeenCalledWith(
      'checkout/updateDelivery',
      expect.objectContaining({ firstName: 'Ada' }),
    )
  })

  it('strips non-digits from identification number and zip', async () => {
    const { store, dispatchSpy } = checkoutStore()
    const wrapper = mount(CheckoutDeliveryForm, { global: { plugins: [store] } })
    await wrapper.find('#delivery-identificationNumber').setValue('12a34')
    expect(dispatchSpy).toHaveBeenCalledWith(
      'checkout/updateDelivery',
      expect.objectContaining({ identificationNumber: '1234' }),
    )
    await wrapper.find('#delivery-zip').setValue('11a0111')
    expect(dispatchSpy).toHaveBeenCalledWith(
      'checkout/updateDelivery',
      expect.objectContaining({ zip: '110111' }),
    )
  })

  it('shows errors after blur', async () => {
    const { store } = checkoutStore({ deliveryErrors: { email: 'Invalid email' } })
    const wrapper = mount(CheckoutDeliveryForm, { global: { plugins: [store] } })
    expect(wrapper.text()).not.toContain('Invalid email')
    await wrapper.find('#delivery-email').trigger('blur')
    expect(wrapper.text()).toContain('Invalid email')
  })
})
