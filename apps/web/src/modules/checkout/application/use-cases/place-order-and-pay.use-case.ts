import { errAsync, type ResultAsync } from 'neverthrow'
import type { Cart } from '@/modules/cart/domain/cart'
import type { CardDraft } from '../../domain/card'
import type { CheckoutResult } from '../../domain/checkout-result'
import type { DeliveryDraft } from '../../domain/delivery'
import {
  checkoutCartEmpty,
  checkoutInvalidCard,
  checkoutInvalidDelivery,
  type CheckoutError,
} from '../../domain/errors/checkout.errors'
import type {
  CheckoutPaymentPort,
  CreatePendingOrderOutput,
} from '../ports/payment/checkout-payment.port'
import { ValidateCardDraftUseCase } from './validate-card-draft.use-case'
import { ValidateDeliveryDraftUseCase } from './validate-delivery-draft.use-case'

export type PlaceOrderAndPayInput = {
  idempotencyKey: string
  cart: Cart
  delivery: DeliveryDraft
  card: CardDraft
}

export type PayPendingOrderInput = {
  transactionUid: string
  card: CardDraft
  delivery: DeliveryDraft
}

export class PlaceOrderAndPayUseCase {
  constructor(
    private readonly checkoutPayment: CheckoutPaymentPort,
    private readonly validateDelivery: ValidateDeliveryDraftUseCase,
    private readonly validateCard: ValidateCardDraftUseCase,
  ) {}

  /** Creates PENDING order only — call before opening the payment result modal. */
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

    const cardResult = this.validateCard.execute(input.card)
    if (cardResult.isErr()) {
      return errAsync(checkoutInvalidCard(cardResult.error.fieldErrors))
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

  /** Charges after a successful createPending — safe to show payment processing UI. */
  pay(input: PayPendingOrderInput): ResultAsync<CheckoutResult, CheckoutError> {
    const deliveryResult = this.validateDelivery.execute(input.delivery)
    if (deliveryResult.isErr()) {
      return errAsync(checkoutInvalidDelivery(deliveryResult.error.fieldErrors))
    }

    const cardResult = this.validateCard.execute(input.card)
    if (cardResult.isErr()) {
      return errAsync(checkoutInvalidCard(cardResult.error.fieldErrors))
    }

    const delivery = deliveryResult.value
    const card = cardResult.value

    return this.checkoutPayment.payTransaction({
      transactionUid: input.transactionUid,
      card: {
        number: card.number,
        holderName: card.holderName,
        expiry: card.expiry,
        cvv: card.cvv,
        installments: card.installments,
      },
      delivery,
    })
  }

  execute(input: PlaceOrderAndPayInput): ResultAsync<CheckoutResult, CheckoutError> {
    return this.createPending(input).andThen((pending) =>
      this.pay({
        transactionUid: pending.transactionUid,
        card: input.card,
        delivery: input.delivery,
      }),
    )
  }
}
