import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { Product, ProductImage } from '../../domain/product'
import ProductCard from './ProductCard.vue'
import ProductImageCarousel from './ProductImageCarousel.vue'

function product(overrides: { stock?: number; images?: ProductImage[] } = {}): Product {
  return new Product(
    1,
    'uid-1',
    'SKU-1',
    'Tote',
    'A nice tote',
    189000,
    overrides.stock ?? 5,
    overrides.images ?? [new ProductImage(1, 'img-1', 'https://cdn.example/a.png')],
  )
}

describe('ProductCard', () => {
  it('renders product info and emits addToCart with the chosen quantity', async () => {
    const p = product()
    const wrapper = mount(ProductCard, {
      props: { product: p },
      global: { stubs: { RouterLink: true } },
    })
    expect(wrapper.text()).toContain('Tote')
    expect(wrapper.text()).toContain('5 in stock')

    const addButton = wrapper.findAll('button').find((b) => b.text().includes('Add to bag'))
    await addButton?.trigger('click')
    expect(wrapper.emitted('addToCart')?.[0]?.[0]).toEqual({ product: p, quantity: 1 })
  })

  it('marks sold-out products', () => {
    const wrapper = mount(ProductCard, {
      props: { product: product({ stock: 0 }) },
      global: { stubs: { RouterLink: true } },
    })
    expect(wrapper.text()).toContain('SOLD OUT')
    expect(wrapper.text()).toContain('Out of stock')
    expect(wrapper.text()).toContain('Sold out')
  })
})

describe('ProductImageCarousel', () => {
  const images = ['/a.png', '/b.png', '/c.png']

  it('shows the first image and navigates with arrows', async () => {
    const wrapper = mount(ProductImageCarousel, { props: { images, alt: 'Tote' } })
    expect(wrapper.find('img').attributes('src')).toContain('/a.png')

    const next = wrapper.findAll('button').find((b) => b.attributes('aria-label') === 'Next image')
    await next?.trigger('click')
    expect(wrapper.find('img').attributes('src')).toContain('/b.png')

    const prev = wrapper.findAll('button').find((b) => b.attributes('aria-label') === 'Previous image')
    await prev?.trigger('click')
    expect(wrapper.find('img').attributes('src')).toContain('/a.png')
  })

  it('wraps around at both ends', async () => {
    const wrapper = mount(ProductImageCarousel, { props: { images, alt: 'Tote' } })
    const prev = wrapper.findAll('button').find((b) => b.attributes('aria-label') === 'Previous image')
    await prev?.trigger('click')
    expect(wrapper.find('img').attributes('src')).toContain('/c.png')
  })

  it('jumps via dot indicators', async () => {
    const wrapper = mount(ProductImageCarousel, { props: { images, alt: 'Tote' } })
    const dot = wrapper.findAll('button').find((b) => b.attributes('aria-label') === 'Show image 3')
    await dot?.trigger('click')
    expect(wrapper.find('img').attributes('src')).toContain('/c.png')
  })

  it('hides navigation with a single image', () => {
    const wrapper = mount(ProductImageCarousel, { props: { images: ['/a.png'], alt: 'Tote' } })
    expect(wrapper.findAll('button')).toHaveLength(0)
  })

  it('resets to the first image when the images prop changes', async () => {
    const wrapper = mount(ProductImageCarousel, { props: { images, alt: 'Tote' } })
    const next = wrapper.findAll('button').find((b) => b.attributes('aria-label') === 'Next image')
    await next?.trigger('click')
    await wrapper.setProps({ images: ['/x.png', '/y.png'] })
    expect(wrapper.find('img').attributes('src')).toContain('/x.png')
  })
})
