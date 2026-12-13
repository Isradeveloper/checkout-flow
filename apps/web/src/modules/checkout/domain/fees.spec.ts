import { describe, expect, it } from 'vitest'
import {
  CHECKOUT_BASE_FEE,
  CHECKOUT_DELIVERY_FEE,
  calculateCheckoutTotals,
} from './fees'

describe('calculateCheckoutTotals', () => {
  it('adds hardcoded base and delivery fees to subtotal', () => {
    expect(calculateCheckoutTotals(100_000)).toEqual({
      subtotal: 100_000,
      baseFee: CHECKOUT_BASE_FEE,
      deliveryFee: CHECKOUT_DELIVERY_FEE,
      total: 100_000 + CHECKOUT_BASE_FEE + CHECKOUT_DELIVERY_FEE,
    })
  })

  it('clamps negative or non-finite subtotals to zero', () => {
    expect(calculateCheckoutTotals(-50).subtotal).toBe(0)
    expect(calculateCheckoutTotals(Number.NaN).total).toBe(
      CHECKOUT_BASE_FEE + CHECKOUT_DELIVERY_FEE,
    )
  })

  it('accepts override fees for future API wiring', () => {
    expect(
      calculateCheckoutTotals(10_000, { baseFee: 1_000, deliveryFee: 2_000 }),
    ).toEqual({
      subtotal: 10_000,
      baseFee: 1_000,
      deliveryFee: 2_000,
      total: 13_000,
    })
  })
})
