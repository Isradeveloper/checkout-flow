import { TransactionStatusCode } from '@checkout-flow/catalog'
import { describe, expect, it } from 'vitest'
import {
  isCheckoutResultStatus,
  messageForPaymentStatus,
} from './checkout-result'

describe('checkout result helpers', () => {
  it('recognizes terminal payment statuses from catalog', () => {
    expect(isCheckoutResultStatus(TransactionStatusCode.APPROVED)).toBe(true)
    expect(isCheckoutResultStatus(TransactionStatusCode.DECLINED)).toBe(true)
    expect(isCheckoutResultStatus(TransactionStatusCode.ERROR)).toBe(true)
    expect(isCheckoutResultStatus(TransactionStatusCode.PENDING)).toBe(false)
    expect(isCheckoutResultStatus(TransactionStatusCode.PROCESSING)).toBe(false)
  })

  it('maps status to a user-facing message', () => {
    expect(messageForPaymentStatus(TransactionStatusCode.APPROVED)).toBe(
      'Payment approved',
    )
    expect(messageForPaymentStatus(TransactionStatusCode.DECLINED)).toBe(
      'Payment declined',
    )
    expect(messageForPaymentStatus(TransactionStatusCode.ERROR)).toBe(
      'Payment could not be completed',
    )
  })
})
