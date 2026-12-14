import { describe, expect, it } from 'vitest'
import {
  CartErrorCode,
  cartInvalidQuantity,
  cartNoMoreStock,
  cartOutOfStock,
  cartStockUnavailable,
} from './errors/cart.errors'

describe('cart errors', () => {
  it('cartOutOfStock exposes OUT_OF_STOCK', () => {
    const error = cartOutOfStock()
    expect(error.code).toBe(CartErrorCode.OUT_OF_STOCK)
    expect(error.message).toContain('out of stock')
  })

  it('cartNoMoreStock includes the product name', () => {
    const error = cartNoMoreStock('Tote')
    expect(error.code).toBe(CartErrorCode.NO_MORE_STOCK)
    expect(error.message).toContain('Tote')
  })

  it('cartInvalidQuantity exposes INVALID_QUANTITY', () => {
    expect(cartInvalidQuantity().code).toBe(CartErrorCode.INVALID_QUANTITY)
  })

  it('cartStockUnavailable exposes STOCK_UNAVAILABLE', () => {
    expect(cartStockUnavailable().code).toBe(CartErrorCode.STOCK_UNAVAILABLE)
  })
})
