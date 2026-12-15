import type { ResultAsync } from 'neverthrow'
import type { AcceptancePayload } from '../../../domain/acceptance'
import type { CardPayMetadata, CardToken } from '../../../domain/card-token'
import type { CheckoutResult } from '../../../domain/checkout-result'
import type { DeliveryDraft } from '../../../domain/delivery'
import type { CheckoutPaymentError } from '../../../domain/errors/checkout.errors'

export type CheckoutPayItemInput = {
  productUid: string
  productName: string
  quantity: number
  expectedUnitPrice: number
}

export type CreatePendingOrderInput = {
  idempotencyKey: string
  customer: Pick<
    DeliveryDraft,
    | 'firstName'
    | 'lastName'
    | 'email'
    | 'phone'
    | 'identificationTypeCode'
    | 'identificationNumber'
  >
  items: CheckoutPayItemInput[]
}

export type CreatePendingOrderOutput = {
  orderUid: string
  orderNumber: string
  transactionUid: string
}

export type PayTransactionInput = {
  transactionUid: string
  cardToken: CardToken
  installments: number
  acceptance: AcceptancePayload
  delivery: DeliveryDraft
  card?: CardPayMetadata
}

export interface CheckoutPaymentPort {
  createPendingOrder(
    input: CreatePendingOrderInput,
  ): ResultAsync<CreatePendingOrderOutput, CheckoutPaymentError>

  payTransaction(
    input: PayTransactionInput,
  ): ResultAsync<CheckoutResult, CheckoutPaymentError>
}
