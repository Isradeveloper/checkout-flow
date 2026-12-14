import { describe, expect, it } from 'vitest'
import { Cart, CartItem } from './cart'

describe('Cart.syncStockLimits', () => {
  it('updates unit price when the catalog price changed', () => {
    const cart = new Cart([
      new CartItem('uid-tote', 'BAG-TOTE-001', 'Everyday Carry Tote', 189000, '', 2, 11),
    ])

    const nextCart = cart.syncStockLimits(
      new Map([['uid-tote', 11]]),
      new Map([['uid-tote', 200000]]),
    )

    expect(nextCart.items).toHaveLength(1)
    expect(nextCart.items[0]?.unitPrice).toBe(200000)
    expect(nextCart.items[0]?.quantity).toBe(2)
    expect(nextCart.totalAmount).toBe(400000)
  })

  it('updates unit price even when stock was not provided', () => {
    const cart = new Cart([
      new CartItem('uid-tote', 'BAG-TOTE-001', 'Everyday Carry Tote', 189000, '', 1, 11),
    ])

    const nextCart = cart.syncPrices(new Map([['uid-tote', 200000]]))

    expect(nextCart.items[0]?.unitPrice).toBe(200000)
    expect(nextCart.items[0]?.quantity).toBe(1)
  })

  it('returns the same cart when nothing changed', () => {
    const cart = new Cart([
      new CartItem('uid-tote', 'BAG-TOTE-001', 'Everyday Carry Tote', 189000, '', 1, 11),
    ])

    const nextCart = cart.syncStockLimits(
      new Map([['uid-tote', 11]]),
      new Map([['uid-tote', 189000]]),
    )

    expect(nextCart).toBe(cart)
  })
})
