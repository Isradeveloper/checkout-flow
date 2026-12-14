import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AppModal from './AppModal.vue'

describe('AppModal', () => {
  it('renders title/description and default + footer slots when open', async () => {
    const wrapper = mount(AppModal, {
      attachTo: document.body,
      props: {
        open: false,
        title: 'My modal',
        description: 'Details here',
      },
      slots: { default: '<p>Body</p>', footer: '<p>Footer</p>' },
    })
    await wrapper.setProps({ open: true })
    await wrapper.vm.$nextTick()
    expect(document.body.textContent).toContain('My modal')
    expect(document.body.textContent).toContain('Details here')
    expect(document.body.textContent).toContain('Body')
    expect(document.body.textContent).toContain('Footer')
    wrapper.unmount()
  })

  it('hides the close button when showCloseButton is false', async () => {
    const wrapper = mount(AppModal, {
      attachTo: document.body,
      props: { open: true, title: 'T', showCloseButton: false },
    })
    await wrapper.vm.$nextTick()
    expect(document.querySelector('button[aria-label="Close"]')).toBeNull()
    wrapper.unmount()
  })
})
