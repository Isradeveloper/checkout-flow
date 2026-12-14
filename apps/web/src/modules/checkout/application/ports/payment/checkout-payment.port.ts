import type { ResultAsync } from 'neverthrow'
import type { CardDraft } from '../../../domain/card'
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
  card: Pick<CardDraft, 'number' | 'holderName' | 'expiry' | 'cvv' | 'installments'>
  delivery: DeliveryDraft
}

export interface CheckoutPaymentPort {
  createPendingOrder(
    input: CreatePendingOrderInput,
  ): ResultAsync<CreatePendingOrderOutput, CheckoutPaymentError>

  payTransaction(
    input: PayTransactionInput,
  ): ResultAsync<CheckoutResult, CheckoutPaymentError>
}
