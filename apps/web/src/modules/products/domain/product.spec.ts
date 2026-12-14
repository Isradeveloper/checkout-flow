import { describe, expect, it } from 'vitest'
import { Product, ProductImage, PRODUCT_PLACEHOLDER_IMAGE } from './product'

function product(overrides: Partial<{ stock: number; images: ProductImage[] }> = {}) {
  return new Product(
    1,
    'uid-1',
    'SKU-1',
    'Tote',
    'Desc',
    1000,
    overrides.stock ?? 5,
    overrides.images ?? [new ProductImage(1, 'img-1', ' https://cdn.example/a.png ')],
  )
}

describe('Product', () => {
  it('trims image urls and drops empty ones', () => {
    const p = product({
      images: [
        new ProductImage(1, 'a', '  https://cdn.example/a.png  '),
        new ProductImage(2, 'b', '   '),
        new ProductImage(3, 'c', 'https://cdn.example/b.png'),
      ],
    })
    expect(p.imageUrls).toEqual(['https://cdn.example/a.png', 'https://cdn.example/b.png'])
  })

  it('falls back to the placeholder when there are no usable images', () => {
    const p = product({ images: [new ProductImage(1, 'a', '  ')] })
    expect(p.imageUrls).toEqual([PRODUCT_PLACEHOLDER_IMAGE])
    expect(p.primaryImageUrl).toBe(PRODUCT_PLACEHOLDER_IMAGE)
  })

  it('primaryImageUrl is the first image url', () => {
    expect(product().primaryImageUrl).toBe('https://cdn.example/a.png')
  })

  it('isAvailable reflects stock', () => {
    expect(product({ stock: 1 }).isAvailable).toBe(true)
    expect(product({ stock: 0 }).isAvailable).toBe(false)
  })

  it('canFulfillQuantity checks the range', () => {
    const p = product({ stock: 3 })
    expect(p.canFulfillQuantity(1)).toBe(true)
    expect(p.canFulfillQuantity(3)).toBe(true)
    expect(p.canFulfillQuantity(0)).toBe(false)
    expect(p.canFulfillQuantity(4)).toBe(false)
    expect(p.canFulfillQuantity(-1)).toBe(false)
  })
})
