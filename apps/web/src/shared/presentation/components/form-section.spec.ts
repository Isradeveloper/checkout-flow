import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import FormSection from './FormSection.vue'

describe('FormSection', () => {
  it('renders title, required hint and slot content by default', () => {
    const wrapper = mount(FormSection, {
      props: { title: 'Delivery' },
      slots: { default: '<p>Field</p>' },
    })
    expect(wrapper.text()).toContain('Delivery')
    expect(wrapper.text()).toContain('Required fields marked')
    expect(wrapper.text()).toContain('Field')
  })

  it('hides the required hint when disabled', () => {
    const wrapper = mount(FormSection, {
      props: { title: 'Card', showRequiredHint: false },
    })
    expect(wrapper.text()).not.toContain('Required fields marked')
  })

  it('uses the provided titleId for aria-labelledby', () => {
    const wrapper = mount(FormSection, {
      props: { title: 'Card', titleId: 'card-title' },
    })
    expect(wrapper.attributes('aria-labelledby')).toBe('card-title')
    expect(wrapper.find('#card-title').exists()).toBe(true)
  })
})
