import { describe, expect, it } from 'vitest'
import {
  isCheckoutResultStatus,
  messageForPaymentStatus,
} from './checkout-result'

describe('checkout-result', () => {
  it('recognizes the three terminal statuses', () => {
    expect(isCheckoutResultStatus('APPROVED')).toBe(true)
    expect(isCheckoutResultStatus('DECLINED')).toBe(true)
    expect(isCheckoutResultStatus('ERROR')).toBe(true)
  })

  it('rejects unknown statuses', () => {
    expect(isCheckoutResultStatus('PENDING')).toBe(false)
    expect(isCheckoutResultStatus('')).toBe(false)
    expect(isCheckoutResultStatus('approved')).toBe(false)
  })

  it('maps a message per status', () => {
    expect(messageForPaymentStatus('APPROVED')).toBe('Payment approved')
    expect(messageForPaymentStatus('DECLINED')).toBe('Payment declined')
    expect(messageForPaymentStatus('ERROR')).toBe('Payment could not be completed')
  })
})
