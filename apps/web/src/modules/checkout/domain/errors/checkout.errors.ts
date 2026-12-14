import type { CardFieldErrors } from '../card'
import type { DeliveryFieldErrors } from '../delivery'

export const CheckoutErrorCode = {
  INVALID_DELIVERY: 'CHECKOUT_INVALID_DELIVERY',
  INVALID_CARD: 'CHECKOUT_INVALID_CARD',
  CART_EMPTY: 'CHECKOUT_CART_EMPTY',
  ORDER_CONFLICT: 'CHECKOUT_ORDER_CONFLICT',
  PAYMENT_FAILED: 'CHECKOUT_PAYMENT_FAILED',
} as const

export type CheckoutErrorCode = (typeof CheckoutErrorCode)[keyof typeof CheckoutErrorCode]

export type CheckoutInvalidDeliveryError = {
  code: typeof CheckoutErrorCode.INVALID_DELIVERY
  message: string
  fieldErrors: DeliveryFieldErrors
}

export type CheckoutInvalidCardError = {
  code: typeof CheckoutErrorCode.INVALID_CARD
  message: string
  fieldErrors: CardFieldErrors
}

export type CheckoutCartEmptyError = {
  code: typeof CheckoutErrorCode.CART_EMPTY
  message: string
}

export type CheckoutOrderConflictIssue = {
  code: string
  message: string
  productUid?: string
  productName?: string | null
}

export type CheckoutOrderConflictError = {
  code: typeof CheckoutErrorCode.ORDER_CONFLICT
  message: string
  issues: CheckoutOrderConflictIssue[]
}

export type CheckoutPaymentFailedError = {
  code: typeof CheckoutErrorCode.PAYMENT_FAILED
  message: string
}

export type CheckoutPaymentError = CheckoutOrderConflictError | CheckoutPaymentFailedError

export type CheckoutError =
  | CheckoutInvalidDeliveryError
  | CheckoutInvalidCardError
  | CheckoutCartEmptyError
  | CheckoutPaymentError

export const checkoutInvalidDelivery = (
  fieldErrors: DeliveryFieldErrors,
): CheckoutInvalidDeliveryError => ({
  code: CheckoutErrorCode.INVALID_DELIVERY,
  message: 'Delivery details are incomplete or invalid',
  fieldErrors,
})

export const checkoutInvalidCard = (
  fieldErrors: CardFieldErrors,
): CheckoutInvalidCardError => ({
  code: CheckoutErrorCode.INVALID_CARD,
  message: 'Card details are incomplete or invalid',
  fieldErrors,
})

export const checkoutCartEmpty = (): CheckoutCartEmptyError => ({
  code: CheckoutErrorCode.CART_EMPTY,
  message: 'Your bag is empty',
})

export const checkoutOrderConflict = (
  message: string,
  issues: CheckoutOrderConflictError['issues'] = [],
): CheckoutOrderConflictError => ({
  code: CheckoutErrorCode.ORDER_CONFLICT,
  message,
  issues,
})

export const checkoutPaymentFailed = (
  message = 'Payment failed unexpectedly',
): CheckoutPaymentFailedError => ({
  code: CheckoutErrorCode.PAYMENT_FAILED,
  message,
})
