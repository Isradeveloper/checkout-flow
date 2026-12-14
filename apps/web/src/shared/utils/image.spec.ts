import { describe, expect, it } from 'vitest'
import { PRODUCT_PLACEHOLDER_IMAGE } from '@/modules/products/domain/product'
import { onProductImageError } from './image'

function fakeEvent(img: HTMLImageElement): Event {
  return { target: img } as unknown as Event
}

describe('onProductImageError', () => {
  it('swaps the broken image for the placeholder once', () => {
    const img = document.createElement('img')
    img.src = 'https://cdn.example/broken.png'
    onProductImageError(fakeEvent(img))
    expect(img.src).toContain(PRODUCT_PLACEHOLDER_IMAGE)
    expect(img.dataset.fallbackApplied).toBe('true')
  })

  it('does not loop when the placeholder also fails', () => {
    const img = document.createElement('img')
    img.dataset.fallbackApplied = 'true'
    img.src = 'https://cdn.example/current.png'
    onProductImageError(fakeEvent(img))
    expect(img.src).toBe('https://cdn.example/current.png')
  })
})
