import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import FormSelect from './FormSelect.vue'

const OPTIONS = [
  { value: 'CO', label: 'Colombia' },
  { value: 'US', label: 'United States' },
]

describe('FormSelect', () => {
  it('shows the selected label or the placeholder', () => {
    const placeholder = mount(FormSelect, {
      props: { label: 'Country', modelValue: '', options: OPTIONS, placeholder: 'Pick one' },
    })
    expect(placeholder.text()).toContain('Pick one')

    const selected = mount(FormSelect, {
      props: { label: 'Country', modelValue: 'US', options: OPTIONS },
    })
    expect(selected.text()).toContain('United States')
  })

  it('shows required marker and error', () => {
    const wrapper = mount(FormSelect, {
      props: { label: 'Country', modelValue: '', options: OPTIONS, required: true, error: 'Pick a country' },
    })
    expect(wrapper.find('[role="alert"]').text()).toBe('Pick a country')
    expect(wrapper.text()).toContain('*')
  })

  it('shows the optional hint', () => {
    const wrapper = mount(FormSelect, {
      props: { label: 'Country', modelValue: '', options: OPTIONS, optional: true },
    })
    expect(wrapper.text()).toContain('optional')
  })

  it('uses explicit id and applies custom class', () => {
    const wrapper = mount(FormSelect, {
      props: { id: 'country-field', label: 'Country', modelValue: '', options: OPTIONS, class: 'extra-cls' },
    })
    expect(wrapper.find('#country-field').exists()).toBe(true)
    expect(wrapper.classes()).toContain('extra-cls')
  })
})
