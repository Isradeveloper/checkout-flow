import type { DeliveryFieldErrors } from '../delivery'

export const CheckoutErrorCode = {
  INVALID_DELIVERY: 'CHECKOUT_INVALID_DELIVERY',
} as const

export type CheckoutErrorCode = (typeof CheckoutErrorCode)[keyof typeof CheckoutErrorCode]

export type CheckoutInvalidDeliveryError = {
  code: typeof CheckoutErrorCode.INVALID_DELIVERY
  message: string
  fieldErrors: DeliveryFieldErrors
}

export type CheckoutError = CheckoutInvalidDeliveryError

export const checkoutInvalidDelivery = (
  fieldErrors: DeliveryFieldErrors,
): CheckoutInvalidDeliveryError => ({
  code: CheckoutErrorCode.INVALID_DELIVERY,
  message: 'Delivery details are incomplete or invalid',
  fieldErrors,
})
