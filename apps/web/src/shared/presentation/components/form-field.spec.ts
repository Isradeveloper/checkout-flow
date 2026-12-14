import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import FormField from './FormField.vue'

describe('FormField', () => {
  it('renders label, required marker and emits updates', async () => {
    const wrapper = mount(FormField, {
      props: { label: 'Email', modelValue: '', required: true },
    })
    expect(wrapper.text()).toContain('Email')
    expect(wrapper.text()).toContain('*')
    await wrapper.find('input').setValue('a@b.co')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['a@b.co'])
  })

  it('shows the optional hint and the error with alert role', () => {
    const wrapper = mount(FormField, {
      props: { label: 'ZIP', modelValue: '', optional: true, error: 'Invalid ZIP' },
    })
    expect(wrapper.text()).toContain('optional')
    const alert = wrapper.find('[role="alert"]')
    expect(alert.exists()).toBe(true)
    expect(alert.text()).toBe('Invalid ZIP')
  })

  it('emits blur from the input', async () => {
    const wrapper = mount(FormField, {
      props: { label: 'Name', modelValue: '' },
    })
    await wrapper.find('input').trigger('blur')
    expect(wrapper.emitted('blur')).toHaveLength(1)
  })

  it('renders the trailing slot when provided', () => {
    const wrapper = mount(FormField, {
      props: { label: 'Card', modelValue: '' },
      slots: { trailing: '<span>visa-icon</span>' },
    })
    expect(wrapper.text()).toContain('visa-icon')
  })

  it('uses the explicit id for the input and error', () => {
    const wrapper = mount(FormField, {
      props: { id: 'field-x', label: 'Name', modelValue: '', error: 'Bad' },
    })
    expect(wrapper.find('#field-x').exists()).toBe(true)
    expect(wrapper.find('#field-x-error').exists()).toBe(true)
  })
})
