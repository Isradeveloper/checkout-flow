import axios from 'axios'
import { ResultAsync } from 'neverthrow'
import { api } from '@/shared/infrastructure/http/api'
import type {
  CheckoutPaymentPort,
  CreatePendingOrderInput,
  CreatePendingOrderOutput,
  PayTransactionInput,
} from '../application/ports/payment/checkout-payment.port'
import { TransactionStatusCode } from '@checkout-flow/catalog'
import {
  isCheckoutResultStatus,
  messageForPaymentStatus,
  type CheckoutResult,
} from '../domain/checkout-result'
import {
  checkoutOrderConflict,
  checkoutPaymentFailed,
  type CheckoutPaymentError,
} from '../domain/errors/checkout.errors'

type CreatePendingOrderResponseDto = {
  orderUid: string
  orderNumber: string
  transactionUid: string
}

type PayTransactionResponseDto = {
  orderNumber: string
  transactionUid: string
  transactionStatus: string
  orderStatus: string
}

type OrderConflictIssueDto = {
  code: string
  message: string
  productUid?: string
  productName?: string | null
  expectedUnitPrice?: number
  currentUnitPrice?: number
  requestedQuantity?: number
  availableStock?: number
}

function mapCreatePendingError(error: unknown): CheckoutPaymentError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status
    const data = error.response?.data as
      | { message?: string; issues?: OrderConflictIssueDto[] }
      | undefined

    if (status === 409) {
      return checkoutOrderConflict(
        data?.message ?? 'Cart is out of date',
        (data?.issues ?? []).map((issue) => ({
          code: issue.code,
          message: issue.message,
          productUid: issue.productUid,
          productName: issue.productName ?? null,
          expectedUnitPrice: issue.expectedUnitPrice,
          currentUnitPrice: issue.currentUnitPrice,
          requestedQuantity: issue.requestedQuantity,
          availableStock: issue.availableStock,
        })),
      )
    }

    if (typeof data?.message === 'string' && data.message.trim()) {
      return checkoutPaymentFailed(data.message)
    }
  }

  return checkoutPaymentFailed('Could not create the order')
}

function mapPayError(error: unknown): CheckoutPaymentError {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; code?: string } | undefined
    if (typeof data?.message === 'string' && data.message.trim()) {
      return checkoutPaymentFailed(data.message)
    }
  }

  return checkoutPaymentFailed('Could not process the payment')
}

function toCheckoutResult(dto: PayTransactionResponseDto): CheckoutResult {
  const status = isCheckoutResultStatus(dto.transactionStatus)
    ? dto.transactionStatus
    : TransactionStatusCode.ERROR

  return {
    status,
    transactionNumber: dto.transactionUid,
    orderNumber: dto.orderNumber,
    message: messageForPaymentStatus(status),
  }
}

export const checkoutPaymentRepository: CheckoutPaymentPort = {
  createPendingOrder(
    input: CreatePendingOrderInput,
  ): ResultAsync<CreatePendingOrderOutput, CheckoutPaymentError> {
    return ResultAsync.fromPromise(
      api
        .post<CreatePendingOrderResponseDto>(
          '/orders',
          {
            customer: {
              firstName: input.customer.firstName,
              lastName: input.customer.lastName,
              email: input.customer.email,
              phone: input.customer.phone,
              identificationTypeCode: input.customer.identificationTypeCode,
              identificationNumber: input.customer.identificationNumber,
            },
            items: input.items.map((item) => ({
              productUid: item.productUid,
              productName: item.productName,
              quantity: item.quantity,
              expectedUnitPrice: item.expectedUnitPrice,
            })),
          },
          {
            headers: {
              'Idempotency-Key': input.idempotencyKey,
            },
          },
        )
        .then(({ data }) => ({
          orderUid: data.orderUid,
          orderNumber: data.orderNumber,
          transactionUid: data.transactionUid,
        })),
      mapCreatePendingError,
    )
  },

  payTransaction(
    input: PayTransactionInput,
  ): ResultAsync<CheckoutResult, CheckoutPaymentError> {
    return ResultAsync.fromPromise(
      api
        .post<PayTransactionResponseDto>(`/transactions/${input.transactionUid}/pay`, {
          cardToken: input.cardToken.id,
          installments: input.installments,
          ...(input.card?.cardLast4 ? { cardLast4: input.card.cardLast4 } : {}),
          ...(input.card?.cardExpMonth != null ? { cardExpMonth: input.card.cardExpMonth } : {}),
          ...(input.card?.cardExpYear != null ? { cardExpYear: input.card.cardExpYear } : {}),
          acceptanceToken: input.acceptance.acceptanceToken,
          acceptPersonalAuth: input.acceptance.acceptPersonalAuth,
          delivery: {
            firstName: input.delivery.firstName,
            lastName: input.delivery.lastName,
            email: input.delivery.email,
            phone: input.delivery.phone,
            identificationTypeCode: input.delivery.identificationTypeCode,
            identificationNumber: input.delivery.identificationNumber,
            address: input.delivery.address,
            city: input.delivery.city,
            state: input.delivery.state,
            zip: input.delivery.zip,
            country: input.delivery.country,
          },
        })
        .then(({ data }) => toCheckoutResult(data)),
      mapPayError,
    )
  },
}
