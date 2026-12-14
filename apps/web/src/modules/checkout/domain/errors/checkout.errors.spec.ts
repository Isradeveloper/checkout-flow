import { describe, expect, it } from 'vitest'
import {
  CheckoutErrorCode,
  checkoutAcceptanceUnavailable,
  checkoutCardNotTokenized,
  checkoutCardTokenizationFailed,
  checkoutCartEmpty,
  checkoutInvalidCard,
  checkoutInvalidDelivery,
  checkoutOrderConflict,
  checkoutPaymentFailed,
  checkoutTermsNotAccepted,
} from './checkout.errors'

describe('checkout errors', () => {
  it('checkoutInvalidDelivery carries field errors', () => {
    const error = checkoutInvalidDelivery({ email: 'Invalid' })
    expect(error.code).toBe(CheckoutErrorCode.INVALID_DELIVERY)
    expect(error.fieldErrors.email).toBe('Invalid')
  })

  it('checkoutInvalidCard carries field errors', () => {
    const error = checkoutInvalidCard({ number: 'Bad' })
    expect(error.code).toBe(CheckoutErrorCode.INVALID_CARD)
    expect(error.fieldErrors.number).toBe('Bad')
  })

  it('checkoutCartEmpty exposes CART_EMPTY', () => {
    expect(checkoutCartEmpty().code).toBe(CheckoutErrorCode.CART_EMPTY)
  })

  it('checkoutOrderConflict defaults issues to empty', () => {
    const error = checkoutOrderConflict('Stale')
    expect(error.code).toBe(CheckoutErrorCode.ORDER_CONFLICT)
    expect(error.issues).toEqual([])
  })

  it('checkoutOrderConflict keeps provided issues', () => {
    const error = checkoutOrderConflict('Stale', [{ code: 'PRICE_MISMATCH', message: 'm' }])
    expect(error.issues).toHaveLength(1)
  })

  it('checkoutPaymentFailed uses default and custom messages', () => {
    expect(checkoutPaymentFailed().message).toBe('Payment failed unexpectedly')
    expect(checkoutPaymentFailed('Boom').message).toBe('Boom')
    expect(checkoutPaymentFailed().code).toBe(CheckoutErrorCode.PAYMENT_FAILED)
  })

  it('checkoutCardTokenizationFailed uses default message', () => {
    expect(checkoutCardTokenizationFailed().code).toBe(
      CheckoutErrorCode.CARD_TOKENIZATION_FAILED,
    )
    expect(checkoutCardTokenizationFailed().message).toContain('verify your card')
    expect(checkoutCardTokenizationFailed('Custom').message).toBe('Custom')
  })

  it('simple factories expose their codes', () => {
    expect(checkoutCardNotTokenized().code).toBe(CheckoutErrorCode.CARD_NOT_TOKENIZED)
    expect(checkoutAcceptanceUnavailable().code).toBe(CheckoutErrorCode.ACCEPTANCE_UNAVAILABLE)
    expect(checkoutAcceptanceUnavailable().message).toContain('unavailable')
    expect(checkoutAcceptanceUnavailable('No terms').message).toBe('No terms')
    expect(checkoutTermsNotAccepted().code).toBe(CheckoutErrorCode.TERMS_NOT_ACCEPTED)
  })
})
