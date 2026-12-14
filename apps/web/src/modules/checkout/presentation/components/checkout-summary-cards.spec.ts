import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createEmptyCardDraft } from '../../domain/card'
import { createEmptyDeliveryDraft } from '../../domain/delivery'
import CheckoutSummaryDeliveryCard from './CheckoutSummaryDeliveryCard.vue'
import CheckoutSummaryPaymentCard from './CheckoutSummaryPaymentCard.vue'
import CheckoutSummaryBagSection from './CheckoutSummaryBagSection.vue'
import CheckoutSummaryPanel from './CheckoutSummaryPanel.vue'
import { CartItem } from '@/modules/cart/domain/cart'

const delivery = {
  ...createEmptyDeliveryDraft(),
  firstName: 'Ada',
  lastName: 'Lovelace',
  identificationTypeCode: 'CC',
  identificationNumber: '1234567890',
  email: 'ada@example.com',
  phone: '+57 3001234567',
  address: 'Calle 1',
  city: 'Bogotá',
  country: 'CO',
}

describe('CheckoutSummaryDeliveryCard', () => {
  it('renders name, identification, contact and address lines', () => {
    const wrapper = mount(CheckoutSummaryDeliveryCard, { props: { delivery } })
    expect(wrapper.text()).toContain('Ada Lovelace')
    expect(wrapper.text()).toContain('CC 1234567890')
    expect(wrapper.text()).toContain('ada@example.com')
    expect(wrapper.text()).toContain('Calle 1')
    expect(wrapper.text()).toContain('Bogotá')
  })

  it('falls back to placeholders with an empty delivery', () => {
    const wrapper = mount(CheckoutSummaryDeliveryCard, {
      props: { delivery: createEmptyDeliveryDraft() },
    })
    expect(wrapper.text()).toContain('—')
  })

  it('emits change from the panel button', async () => {
    const wrapper = mount(CheckoutSummaryDeliveryCard, { props: { delivery } })
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('change')).toHaveLength(1)
  })
})

describe('CheckoutSummaryPaymentCard', () => {
  const card = { ...createEmptyCardDraft(), holderName: 'Ada Lovelace', expiry: '12/35', installments: 3 }

  it('shows brand + last4 when both exist', () => {
    const wrapper = mount(CheckoutSummaryPaymentCard, {
      props: { card, cardLast4: '1111', cardBrand: 'visa' },
    })
    expect(wrapper.text()).toContain('Visa')
    expect(wrapper.text()).toContain('Ending in 1111')
    expect(wrapper.text()).toContain('Ada Lovelace')
    expect(wrapper.text()).toContain('Exp 12/35')
  })

  it('shows only last4 without a brand', () => {
    const wrapper = mount(CheckoutSummaryPaymentCard, {
      props: { card: createEmptyCardDraft(), cardLast4: '4242', cardBrand: null },
    })
    expect(wrapper.text()).toContain('Card ending in 4242')
  })

  it('falls back to a generic label with nothing', () => {
    const wrapper = mount(CheckoutSummaryPaymentCard, {
      props: { card: createEmptyCardDraft(), cardLast4: null, cardBrand: null },
    })
    expect(wrapper.text()).toContain('Card on file')
  })

  it('emits change', async () => {
    const wrapper = mount(CheckoutSummaryPaymentCard, {
      props: { card, cardLast4: '1111', cardBrand: 'visa' },
    })
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('change')).toHaveLength(1)
  })
})

describe('CheckoutSummaryBagSection', () => {
  it('lists items with quantity and line totals', () => {
    const items = [new CartItem('uid-1', 'SKU-1', 'Tote', 1000, '/img.png', 2, 10)]
    const wrapper = mount(CheckoutSummaryBagSection, { props: { items } })
    expect(wrapper.text()).toContain('Tote')
    expect(wrapper.text()).toContain('SKU-1')
    expect(wrapper.text()).toContain('×2')
  })

  it('emits change', async () => {
    const wrapper = mount(CheckoutSummaryBagSection, { props: { items: [] } })
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('change')).toHaveLength(1)
  })
})

describe('CheckoutSummaryPanel', () => {
  it('renders title, slot and emits change', async () => {
    const wrapper = mount(CheckoutSummaryPanel, {
      props: { title: 'DELIVERY' },
      slots: { default: '<p>Content</p>' },
    })
    expect(wrapper.text()).toContain('DELIVERY')
    expect(wrapper.text()).toContain('Content')
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('change')).toHaveLength(1)
  })
})
