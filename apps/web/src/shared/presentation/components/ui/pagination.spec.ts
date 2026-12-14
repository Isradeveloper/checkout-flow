import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Pagination from './Pagination.vue'

function labels(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('button').map((b) => b.text())
}

describe('Pagination', () => {
  it('shows all pages when total is small and emits on click', async () => {
    const wrapper = mount(Pagination, {
      props: { currentPage: 1, totalPages: 3, totalItems: 30, pageSize: 10 },
    })
    expect(labels(wrapper)).toEqual(['1', '2', '3'])
    await wrapper.findAll('button')[1]?.trigger('click')
    expect(wrapper.emitted('change-page')?.[0]).toEqual([2])
  })

  it('compresses the middle with ellipses', () => {
    const wrapper = mount(Pagination, {
      props: { currentPage: 5, totalPages: 10, totalItems: 100, pageSize: 10 },
    })
    expect(labels(wrapper)).toEqual(['1', '...', '4', '5', '6', '...', '10'])
  })

  it('shows the head window near the start', () => {
    const wrapper = mount(Pagination, {
      props: { currentPage: 2, totalPages: 10, totalItems: 100, pageSize: 10 },
    })
    expect(labels(wrapper)).toEqual(['1', '2', '3', '4', '...', '10'])
  })

  it('shows the tail window near the end and does not emit for the current page', async () => {
    const wrapper = mount(Pagination, {
      props: { currentPage: 9, totalPages: 10, totalItems: 100, pageSize: 10 },
    })
    expect(labels(wrapper)).toEqual(['1', '...', '7', '8', '9', '10'])
    await wrapper.findAll('button')[4]?.trigger('click')
    expect(wrapper.emitted('change-page')).toBeUndefined()
  })
})
