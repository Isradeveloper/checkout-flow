import type { CardFieldErrors } from '../card'
import type { DeliveryFieldErrors } from '../delivery'

export const CheckoutErrorCode = {
  INVALID_DELIVERY: 'CHECKOUT_INVALID_DELIVERY',
  INVALID_CARD: 'CHECKOUT_INVALID_CARD',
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

export type CheckoutError = CheckoutInvalidDeliveryError | CheckoutInvalidCardError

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
