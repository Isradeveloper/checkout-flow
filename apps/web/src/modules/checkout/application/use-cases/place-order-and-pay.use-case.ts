import { errAsync, type ResultAsync } from 'neverthrow'
import type { Cart } from '@/modules/cart/domain/cart'
import {
  buildAcceptancePayload,
  type AcceptanceState,
  type AcceptanceTerms,
} from '../../domain/acceptance'
import type { CardPayMetadata, CardToken } from '../../domain/card-token'
import type { CheckoutResult } from '../../domain/checkout-result'
import type { DeliveryDraft } from '../../domain/delivery'
import {
  checkoutCardNotTokenized,
  checkoutCartEmpty,
  checkoutInvalidDelivery,
  type CheckoutError,
} from '../../domain/errors/checkout.errors'
import type {
  CheckoutPaymentPort,
  CreatePendingOrderOutput,
} from '../ports/payment/checkout-payment.port'
import { ValidateDeliveryDraftUseCase } from './validate-delivery-draft.use-case'

export type PlaceOrderAndPayInput = {
  idempotencyKey: string
  cart: Cart
  delivery: DeliveryDraft
  cardToken: CardToken | null
}

export type PayPendingOrderInput = {
  transactionUid: string
  cardToken: CardToken | null
  installments: number
  acceptanceTerms: AcceptanceTerms | null
  acceptance: AcceptanceState
  delivery: DeliveryDraft
  card?: CardPayMetadata
}

export class PlaceOrderAndPayUseCase {
  constructor(
    private readonly checkoutPayment: CheckoutPaymentPort,
    private readonly validateDelivery: ValidateDeliveryDraftUseCase,
  ) {}

  createPending(
    input: PlaceOrderAndPayInput,
  ): ResultAsync<CreatePendingOrderOutput, CheckoutError> {
    if (input.cart.items.length === 0) {
      return errAsync(checkoutCartEmpty())
    }

    const deliveryResult = this.validateDelivery.execute(input.delivery)
    if (deliveryResult.isErr()) {
      return errAsync(checkoutInvalidDelivery(deliveryResult.error.fieldErrors))
    }

    if (!input.cardToken) {
      return errAsync(checkoutCardNotTokenized())
    }

    const delivery = deliveryResult.value

    return this.checkoutPayment.createPendingOrder({
      idempotencyKey: input.idempotencyKey,
      customer: {
        firstName: delivery.firstName,
        lastName: delivery.lastName,
        email: delivery.email,
        phone: delivery.phone,
        identificationTypeCode: delivery.identificationTypeCode,
        identificationNumber: delivery.identificationNumber,
      },
      items: input.cart.items.map((item) => ({
        productUid: item.productUid,
        productName: item.name,
        quantity: item.quantity,
        expectedUnitPrice: item.unitPrice,
      })),
    })
  }

  pay(input: PayPendingOrderInput): ResultAsync<CheckoutResult, CheckoutError> {
    const deliveryResult = this.validateDelivery.execute(input.delivery)
    if (deliveryResult.isErr()) {
      return errAsync(checkoutInvalidDelivery(deliveryResult.error.fieldErrors))
    }

    if (!input.cardToken) {
      return errAsync(checkoutCardNotTokenized())
    }

    const acceptance = buildAcceptancePayload(input.acceptanceTerms, input.acceptance)
    if (acceptance.isErr()) {
      return errAsync(acceptance.error)
    }

    return this.checkoutPayment.payTransaction({
      transactionUid: input.transactionUid,
      cardToken: input.cardToken,
      installments: input.installments,
      acceptance: acceptance.value,
      delivery: deliveryResult.value,
      card: input.card,
    })
  }
}
