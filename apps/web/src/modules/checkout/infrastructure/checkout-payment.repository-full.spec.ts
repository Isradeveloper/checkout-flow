import axios from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { postMock } = vi.hoisted(() => ({
  postMock: vi.fn<(url: string, body: unknown, config?: unknown) => Promise<{ data: unknown }>>(),
}))

vi.mock('@/shared/infrastructure/http/api', () => ({
  api: { post: postMock },
}))

import { checkoutPaymentRepository } from './checkout-payment.repository'
import { CheckoutErrorCode } from '../domain/errors/checkout.errors'

const CUSTOMER = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  phone: '+57 3001234567',
  identificationTypeCode: 'CC',
  identificationNumber: '1234567890',
}

const DELIVERY = {
  ...CUSTOMER,
  address: 'Calle 1',
  city: 'Bogotá',
  state: null,
  zip: null,
  country: 'CO',
}

function axiosError(status: number, data?: unknown) {
  return Object.assign(new Error('request failed'), {
    isAxiosError: true,
    response: { status, data },
  })
}

describe('checkoutPaymentRepository.createPendingOrder', () => {
  beforeEach(() => {
    postMock.mockReset()
    vi.spyOn(axios, 'isAxiosError').mockReturnValue(true)
  })

  it('posts customer/items with the idempotency header', async () => {
    postMock.mockResolvedValue({
      data: { orderUid: 'o1', orderNumber: 'ORD-1', transactionUid: 'tx1' },
    })

    const result = await checkoutPaymentRepository.createPendingOrder({
      idempotencyKey: 'key-1',
      customer: CUSTOMER,
      items: [{ productUid: 'p1', productName: 'Mug', quantity: 2, expectedUnitPrice: 1000 }],
    })

    expect(result._unsafeUnwrap()).toEqual({
      orderUid: 'o1',
      orderNumber: 'ORD-1',
      transactionUid: 'tx1',
    })
    const [url, body, config] = postMock.mock.calls[0]!
    expect(url).toBe('/orders')
    expect(body).toMatchObject({
      customer: CUSTOMER,
      items: [{ productUid: 'p1', productName: 'Mug', quantity: 2, expectedUnitPrice: 1000 }],
    })
    expect(config).toEqual({ headers: { 'Idempotency-Key': 'key-1' } })
  })

  it('maps 409 to ORDER_CONFLICT with mapped issues', async () => {
    postMock.mockRejectedValue(
      axiosError(409, {
        message: 'Cart is stale',
        issues: [
          {
            code: 'PRICE_MISMATCH',
            message: 'Price changed',
            productUid: 'p1',
            currentUnitPrice: 1500,
          },
        ],
      }),
    )

    const result = await checkoutPaymentRepository.createPendingOrder({
      idempotencyKey: 'k',
      customer: CUSTOMER,
      items: [],
    })

    const error = result._unsafeUnwrapErr()
    expect(error.code).toBe(CheckoutErrorCode.ORDER_CONFLICT)
    if (error.code === CheckoutErrorCode.ORDER_CONFLICT) {
      expect(error.issues).toHaveLength(1)
      expect(error.issues[0]).toMatchObject({
        code: 'PRICE_MISMATCH',
        productUid: 'p1',
        currentUnitPrice: 1500,
        productName: null,
      })
    }
  })

  it('maps a provider message to PAYMENT_FAILED', async () => {
    postMock.mockRejectedValue(axiosError(400, { message: 'Bad order' }))
    const result = await checkoutPaymentRepository.createPendingOrder({
      idempotencyKey: 'k',
      customer: CUSTOMER,
      items: [],
    })
    expect(result._unsafeUnwrapErr()).toMatchObject({
      code: CheckoutErrorCode.PAYMENT_FAILED,
      message: 'Bad order',
    })
  })

  it('falls back to a generic message without provider detail', async () => {
    postMock.mockRejectedValue(axiosError(500, {}))
    const result = await checkoutPaymentRepository.createPendingOrder({
      idempotencyKey: 'k',
      customer: CUSTOMER,
      items: [],
    })
    expect(result._unsafeUnwrapErr().message).toBe('Could not create the order')
  })

  it('falls back for non-axios errors', async () => {
    vi.spyOn(axios, 'isAxiosError').mockReturnValue(false)
    postMock.mockRejectedValue(new Error('boom'))
    const result = await checkoutPaymentRepository.createPendingOrder({
      idempotencyKey: 'k',
      customer: CUSTOMER,
      items: [],
    })
    expect(result._unsafeUnwrapErr().message).toBe('Could not create the order')
  })
})

describe('checkoutPaymentRepository.payTransaction', () => {
  beforeEach(() => {
    postMock.mockReset()
    vi.spyOn(axios, 'isAxiosError').mockReturnValue(true)
  })

  const input = {
    transactionUid: 'tx1',
    cardToken: { id: 'tok_abc' },
    installments: 3,
    acceptance: { acceptanceToken: 'acc-1', acceptPersonalAuth: 'auth-1' },
    delivery: DELIVERY,
  }

  it('maps a declined status', async () => {
    postMock.mockResolvedValue({
      data: {
        orderNumber: 'ORD-1',
        transactionUid: 'tx1',
        transactionStatus: 'DECLINED',
        orderStatus: 'PENDING',
      },
    })
    const result = await checkoutPaymentRepository.payTransaction(input)
    expect(result._unsafeUnwrap()).toMatchObject({
      status: 'DECLINED',
      message: 'Payment declined',
    })
  })

  it('maps unknown statuses to ERROR', async () => {
    postMock.mockResolvedValue({
      data: {
        orderNumber: 'ORD-1',
        transactionUid: 'tx1',
        transactionStatus: 'WEIRD',
        orderStatus: 'PENDING',
      },
    })
    const result = await checkoutPaymentRepository.payTransaction(input)
    expect(result._unsafeUnwrap().status).toBe('ERROR')
  })

  it('maps provider message on pay failure', async () => {
    postMock.mockRejectedValue(axiosError(402, { message: 'Card declined by issuer' }))
    const result = await checkoutPaymentRepository.payTransaction(input)
    expect(result._unsafeUnwrapErr().message).toBe('Card declined by issuer')
  })

  it('falls back generically on pay failure without message', async () => {
    postMock.mockRejectedValue(axiosError(500, {}))
    const result = await checkoutPaymentRepository.payTransaction(input)
    expect(result._unsafeUnwrapErr().message).toBe('Could not process the payment')
  })
})
