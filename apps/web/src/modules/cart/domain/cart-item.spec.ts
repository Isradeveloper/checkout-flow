import { describe, expect, it } from 'vitest'
import { CartItem } from './cart'

describe('CartItem', () => {
  const base = new CartItem('uid-1', 'SKU-1', 'Tote', 1000, '/img.png', 2, 10)

  it('withQuantity returns a new item preserving the rest', () => {
    const next = base.withQuantity(5)
    expect(next).not.toBe(base)
    expect(next.quantity).toBe(5)
    expect(next.productUid).toBe('uid-1')
    expect(next.sku).toBe('SKU-1')
    expect(next.name).toBe('Tote')
    expect(next.unitPrice).toBe(1000)
    expect(next.imageUrl).toBe('/img.png')
    expect(next.maxQuantity).toBe(10)
  })

  it('withUnitPrice returns a new item preserving the rest', () => {
    const next = base.withUnitPrice(1500)
    expect(next).not.toBe(base)
    expect(next.unitPrice).toBe(1500)
    expect(next.quantity).toBe(2)
    expect(next.maxQuantity).toBe(10)
  })

  it('defaults maxQuantity to infinity', () => {
    const item = new CartItem('uid-2', 'SKU-2', 'Cap', 500, '', 1)
    expect(item.maxQuantity).toBe(Number.POSITIVE_INFINITY)
  })
})
