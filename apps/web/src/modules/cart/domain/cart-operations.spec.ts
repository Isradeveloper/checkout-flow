import { describe, expect, it } from 'vitest'
import { Cart, CartItem } from './cart'

function item(overrides: Partial<ConstructorParameters<typeof CartItem>[0] extends never ? never : Record<string, unknown>> = {}) {
  return new CartItem(
    (overrides.productUid as string) ?? 'uid-1',
    (overrides.sku as string) ?? 'SKU-1',
    (overrides.name as string) ?? 'Tote',
    (overrides.unitPrice as number) ?? 1000,
    (overrides.imageUrl as string) ?? '/img.png',
    (overrides.quantity as number) ?? 1,
    (overrides.maxQuantity as number) ?? 10,
  )
}

describe('Cart.addItem', () => {
  it('adds a new item clamped to max stock', () => {
    const cart = new Cart()
    const next = cart.addItem(item({ quantity: 15 }), 10)
    expect(next.items).toHaveLength(1)
    expect(next.items[0]?.quantity).toBe(10)
    expect(next.items[0]?.maxQuantity).toBe(10)
  })

  it('returns the same cart when stock is zero for a new item', () => {
    const cart = new Cart()
    expect(cart.addItem(item(), 0)).toBe(cart)
  })

  it('increases quantity of an existing item clamped to max stock', () => {
    const cart = new Cart([item({ quantity: 3 })])
    const next = cart.addItem(item({ quantity: 4 }), 5)
    expect(next.items).toHaveLength(1)
    expect(next.items[0]?.quantity).toBe(5)
    expect(next.items[0]?.maxQuantity).toBe(5)
  })

  it('does not mutate the original cart', () => {
    const cart = new Cart([item({ quantity: 1 })])
    cart.addItem(item({ quantity: 2 }), 10)
    expect(cart.items[0]?.quantity).toBe(1)
  })
})

describe('Cart.updateItemQuantity', () => {
  it('updates quantity clamped to max stock', () => {
    const cart = new Cart([item({ quantity: 2 })])
    const next = cart.updateItemQuantity('uid-1', 20, 8)
    expect(next.items[0]?.quantity).toBe(8)
    expect(next.items[0]?.maxQuantity).toBe(8)
  })

  it('removes the item when quantity is below 1', () => {
    const cart = new Cart([item({ quantity: 2 })])
    const next = cart.updateItemQuantity('uid-1', 0, 8)
    expect(next.items).toHaveLength(0)
  })

  it('removes the item when max stock is zero', () => {
    const cart = new Cart([item({ quantity: 2 })])
    const next = cart.updateItemQuantity('uid-1', 3, 0)
    expect(next.items).toHaveLength(0)
  })

  it('returns the same cart when the product is not present', () => {
    const cart = new Cart([item()])
    expect(cart.updateItemQuantity('missing', 5, 10)).toBe(cart)
  })

  it('treats negative max stock as zero and removes', () => {
    const cart = new Cart([item({ quantity: 2 })])
    const next = cart.updateItemQuantity('uid-1', 2, -3)
    expect(next.items).toHaveLength(0)
  })
})

describe('Cart.removeItem / clear / totals', () => {
  it('removeItem drops only the matching product', () => {
    const cart = new Cart([item({ productUid: 'a' }), item({ productUid: 'b' })])
    const next = cart.removeItem('a')
    expect(next.items.map((i) => i.productUid)).toEqual(['b'])
  })

  it('clear empties a non-empty cart', () => {
    const cart = new Cart([item()])
    expect(cart.clear().items).toHaveLength(0)
  })

  it('clear returns the same instance when already empty', () => {
    const cart = new Cart()
    expect(cart.clear()).toBe(cart)
  })

  it('computes totalQuantity and totalAmount', () => {
    const cart = new Cart([
      item({ productUid: 'a', unitPrice: 1000, quantity: 2 }),
      item({ productUid: 'b', unitPrice: 500, quantity: 3 }),
    ])
    expect(cart.totalQuantity).toBe(5)
    expect(cart.totalAmount).toBe(3500)
  })
})

describe('Cart.syncStockLimits', () => {
  it('drops out-of-stock items and clamps quantity to stock', () => {
    const cart = new Cart([
      item({ productUid: 'a', quantity: 5 }),
      item({ productUid: 'b', quantity: 2 }),
      item({ productUid: 'c', quantity: 1 }),
    ])
    const next = cart.syncStockLimits(
      new Map([
        ['a', 3],
        ['b', 0],
      ]),
    )
    expect(next.items.map((i) => i.productUid)).toEqual(['a', 'c'])
    expect(next.items[0]?.quantity).toBe(3)
    expect(next.items[0]?.maxQuantity).toBe(3)
    expect(next).not.toBe(cart)
  })

  it('keeps items without a stock entry untouched when price is unchanged', () => {
    const original = item({ quantity: 2, maxQuantity: 7 })
    const cart = new Cart([original])
    const next = cart.syncStockLimits(new Map())
    expect(next).toBe(cart)
    expect(next.items[0]).toBe(original)
  })

  it('updates price without stock entry and marks changed', () => {
    const cart = new Cart([item({ quantity: 1 })])
    const next = cart.syncStockLimits(new Map(), new Map([['uid-1', 2222]]))
    expect(next.items[0]?.unitPrice).toBe(2222)
    expect(next).not.toBe(cart)
  })

  it('updates both stock and price together', () => {
    const cart = new Cart([item({ quantity: 4, unitPrice: 1000 })])
    const next = cart.syncStockLimits(new Map([['uid-1', 2]]), new Map([['uid-1', 777]]))
    expect(next.items[0]?.quantity).toBe(2)
    expect(next.items[0]?.unitPrice).toBe(777)
    expect(next.items[0]?.maxQuantity).toBe(2)
  })

  it('clamps negative stock to zero and drops the item', () => {
    const cart = new Cart([item({ quantity: 2 })])
    const next = cart.syncStockLimits(new Map([['uid-1', -5]]))
    expect(next.items).toHaveLength(0)
  })
})
