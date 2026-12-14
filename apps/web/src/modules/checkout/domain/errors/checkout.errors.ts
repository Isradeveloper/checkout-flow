import type { CardFieldErrors } from '../card'
import type { DeliveryFieldErrors } from '../delivery'

export const CheckoutErrorCode = {
  INVALID_DELIVERY: 'CHECKOUT_INVALID_DELIVERY',
  INVALID_CARD: 'CHECKOUT_INVALID_CARD',
  CART_EMPTY: 'CHECKOUT_CART_EMPTY',
  ORDER_CONFLICT: 'CHECKOUT_ORDER_CONFLICT',
  PAYMENT_FAILED: 'CHECKOUT_PAYMENT_FAILED',
  CARD_TOKENIZATION_FAILED: 'CHECKOUT_CARD_TOKENIZATION_FAILED',
  CARD_NOT_TOKENIZED: 'CHECKOUT_CARD_NOT_TOKENIZED',
  ACCEPTANCE_UNAVAILABLE: 'CHECKOUT_ACCEPTANCE_UNAVAILABLE',
  TERMS_NOT_ACCEPTED: 'CHECKOUT_TERMS_NOT_ACCEPTED',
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
  expectedUnitPrice?: number
  currentUnitPrice?: number
  requestedQuantity?: number
  availableStock?: number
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

export type CheckoutCardTokenizationError = {
  code: typeof CheckoutErrorCode.CARD_TOKENIZATION_FAILED
  message: string
}

export type CheckoutCardNotTokenizedError = {
  code: typeof CheckoutErrorCode.CARD_NOT_TOKENIZED
  message: string
}

export type CheckoutAcceptanceUnavailableError = {
  code: typeof CheckoutErrorCode.ACCEPTANCE_UNAVAILABLE
  message: string
}

export type CheckoutTermsNotAcceptedError = {
  code: typeof CheckoutErrorCode.TERMS_NOT_ACCEPTED
  message: string
}

export type CheckoutError =
  | CheckoutInvalidDeliveryError
  | CheckoutInvalidCardError
  | CheckoutCartEmptyError
  | CheckoutPaymentError
  | CheckoutCardTokenizationError
  | CheckoutCardNotTokenizedError
  | CheckoutAcceptanceUnavailableError
  | CheckoutTermsNotAcceptedError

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

export const checkoutCardTokenizationFailed = (
  message = 'We could not verify your card. Check the details and try again.',
): CheckoutCardTokenizationError => ({
  code: CheckoutErrorCode.CARD_TOKENIZATION_FAILED,
  message,
})

export const checkoutCardNotTokenized = (): CheckoutCardNotTokenizedError => ({
  code: CheckoutErrorCode.CARD_NOT_TOKENIZED,
  message: 'Confirm your card details before paying',
})

export const checkoutAcceptanceUnavailable = (
  message = 'Payment terms are unavailable. Try again.',
): CheckoutAcceptanceUnavailableError => ({
  code: CheckoutErrorCode.ACCEPTANCE_UNAVAILABLE,
  message,
})

export const checkoutTermsNotAccepted = (): CheckoutTermsNotAcceptedError => ({
  code: CheckoutErrorCode.TERMS_NOT_ACCEPTED,
  message: 'Accept both payment terms to continue',
})
