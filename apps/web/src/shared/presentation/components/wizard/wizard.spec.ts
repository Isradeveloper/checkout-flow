import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AppWizard from './AppWizard.vue'
import AppWizardFooter from './AppWizardFooter.vue'
import { isFirstWizardStep, isLastWizardStep, wizardStepIndex, type WizardStep } from './types'

const STEPS: WizardStep[] = [
  { id: 'delivery', label: 'Delivery' },
  { id: 'card', label: 'Card' },
]

describe('wizard helpers', () => {
  it('finds step indexes and roles', () => {
    expect(wizardStepIndex(STEPS, 'delivery')).toBe(0)
    expect(wizardStepIndex(STEPS, 'card')).toBe(1)
    expect(wizardStepIndex(STEPS, 'missing')).toBe(-1)
    expect(isFirstWizardStep(STEPS, 'delivery')).toBe(true)
    expect(isFirstWizardStep(STEPS, 'missing')).toBe(true)
    expect(isFirstWizardStep(STEPS, 'card')).toBe(false)
    expect(isLastWizardStep(STEPS, 'card')).toBe(true)
    expect(isLastWizardStep(STEPS, 'delivery')).toBe(false)
    expect(isLastWizardStep(STEPS, 'missing')).toBe(false)
  })
})

describe('AppWizard', () => {
  it('renders the named slot for the current step and step states', () => {
    const wrapper = mount(AppWizard, {
      props: { steps: STEPS, step: 'card' },
      slots: {
        delivery: '<p>Delivery slot</p>',
        card: '<p>Card slot</p>',
      },
    })
    expect(wrapper.text()).toContain('Card slot')
    expect(wrapper.text()).not.toContain('Delivery slot')
    expect(wrapper.text()).toContain('Delivery')
    expect(wrapper.text()).toContain('Card')
  })

  it('falls back to the default slot without a named one', () => {
    const wrapper = mount(AppWizard, {
      props: { steps: STEPS, step: 'unknown' },
      slots: { default: '<p>Fallback</p>' },
    })
    expect(wrapper.text()).toContain('Fallback')
  })
})

describe('AppWizardFooter', () => {
  it('shows Cancel on the first step and emits it', async () => {
    const wrapper = mount(AppWizardFooter, { props: { steps: STEPS, step: 'delivery' } })
    expect(wrapper.text()).toContain('Cancel')
    await wrapper.findAll('button')[0]?.trigger('click')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  it('shows Back on later steps and emits next/finish when last', async () => {
    const wrapper = mount(AppWizardFooter, { props: { steps: STEPS, step: 'card' } })
    expect(wrapper.text()).toContain('Back')
    await wrapper.findAll('button')[1]?.trigger('click')
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('emits next when not on the last step', async () => {
    const wrapper = mount(AppWizardFooter, { props: { steps: STEPS, step: 'delivery' } })
    await wrapper.findAll('button')[1]?.trigger('click')
    expect(wrapper.emitted('next')).toHaveLength(1)
  })

  it('respects custom labels', () => {
    const wrapper = mount(AppWizardFooter, {
      props: {
        steps: STEPS,
        step: 'delivery',
        cancelLabel: 'Close',
        nextLabel: 'Continue',
      },
    })
    expect(wrapper.text()).toContain('Close')
    expect(wrapper.text()).toContain('Continue')
  })
})
