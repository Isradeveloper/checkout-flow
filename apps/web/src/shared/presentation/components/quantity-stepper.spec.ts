import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import QuantityStepper from './QuantityStepper.vue'

describe('QuantityStepper', () => {
  it('increments within bounds', async () => {
    const wrapper = mount(QuantityStepper, {
      props: { modelValue: 2, min: 1, max: 3, productName: 'Tote' },
    })
    await wrapper.findAll('button')[1]?.trigger('click')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([3])
  })

  it('decrements within bounds', async () => {
    const wrapper = mount(QuantityStepper, {
      props: { modelValue: 2, min: 1, max: 3, productName: 'Tote' },
    })
    await wrapper.findAll('button')[0]?.trigger('click')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([1])
  })

  it('disables decrease at min and increase at max', () => {
    const atMin = mount(QuantityStepper, {
      props: { modelValue: 1, min: 1, max: 5, productName: 'Tote' },
    })
    expect(atMin.findAll('button')[0]?.attributes('disabled')).toBeDefined()

    const atMax = mount(QuantityStepper, {
      props: { modelValue: 5, min: 1, max: 5, productName: 'Tote' },
    })
    expect(atMax.findAll('button')[1]?.attributes('disabled')).toBeDefined()
  })

  it('respects the disabled prop', () => {
    const wrapper = mount(QuantityStepper, {
      props: { modelValue: 2, disabled: true, productName: 'Tote' },
    })
    expect(wrapper.findAll('button')[0]?.attributes('disabled')).toBeDefined()
    expect(wrapper.findAll('button')[1]?.attributes('disabled')).toBeDefined()
  })

  it('shows the label and current quantity', () => {
    const wrapper = mount(QuantityStepper, {
      props: { modelValue: 4, productName: 'Tote Bag', label: 'Qty' },
    })
    expect(wrapper.text()).toContain('Qty')
    expect(wrapper.find('output').text()).toBe('4')
  })
})
