import { okAsync } from 'neverthrow'
import { describe, expect, it, vi } from 'vitest'
import type { Cart } from '@/modules/cart/domain/cart'
import type { AcceptanceTerms } from '../../domain/acceptance'
import type { CardToken } from '../../domain/card-token'
import { createEmptyDeliveryDraft } from '../../domain/delivery'
import type { CheckoutPaymentPort } from '../ports/payment/checkout-payment.port'
import { PlaceOrderAndPayUseCase } from './place-order-and-pay.use-case'
import { ValidateDeliveryDraftUseCase } from './validate-delivery-draft.use-case'

const TOKEN: CardToken = { id: 'tok_stagtest_abc' }

const TERMS: AcceptanceTerms = {
  endUserPolicy: { acceptanceToken: 'eyJ.policy', permalink: 'https://external-gateway.example/terms.pdf' },
  personalDataAuth: { acceptanceToken: 'eyJ.personal', permalink: 'https://external-gateway.example/personal.pdf' },
  fetchedAt: 0,
}

const DELIVERY = {
  ...createEmptyDeliveryDraft(),
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  phone: '+573001234567',
  identificationTypeCode: 'CC',
  identificationNumber: '1234567890',
  address: 'Calle 1 #2-3',
  city: 'Bogotá',
  country: 'CO',
}

const CART = {
  items: [{ productUid: 'p1', name: 'Mug', quantity: 2, unitPrice: 10000 }],
} as unknown as Cart

function setup() {
  const checkoutPayment = {
    createPendingOrder: vi.fn<CheckoutPaymentPort['createPendingOrder']>(() =>
      okAsync({ orderUid: 'o1', orderNumber: 'ORD-1', transactionUid: 'tx1' }),
    ),
    payTransaction: vi.fn<CheckoutPaymentPort['payTransaction']>(() =>
      okAsync({
        status: 'APPROVED',
        transactionNumber: 'tx1',
        orderNumber: 'ORD-1',
        message: 'Payment approved',
      }),
    ),
  }
  const useCase = new PlaceOrderAndPayUseCase(checkoutPayment, new ValidateDeliveryDraftUseCase())
  return { checkoutPayment, useCase }
}

describe('PlaceOrderAndPayUseCase', () => {
  it('does not create an order when the card was not tokenized', async () => {
    const { checkoutPayment, useCase } = setup()

    const result = await useCase.createPending({
      idempotencyKey: 'k1',
      cart: CART,
      delivery: DELIVERY,
      cardToken: null,
    })

    expect(result._unsafeUnwrapErr().code).toBe('CHECKOUT_CARD_NOT_TOKENIZED')
    expect(checkoutPayment.createPendingOrder).not.toHaveBeenCalled()
  })

  it('does not charge unless both contracts are accepted', async () => {
    const { checkoutPayment, useCase } = setup()

    const result = await useCase.pay({
      transactionUid: 'tx1',
      cardToken: TOKEN,
      installments: 1,
      acceptanceTerms: TERMS,
      acceptance: { endUserPolicy: true, personalDataAuth: false },
      delivery: DELIVERY,
    })

    expect(result._unsafeUnwrapErr().code).toBe('CHECKOUT_TERMS_NOT_ACCEPTED')
    expect(checkoutPayment.payTransaction).not.toHaveBeenCalled()
  })

  it('forwards masked card metadata to the payment port', async () => {
    const { checkoutPayment, useCase } = setup()

    const result = await useCase.pay({
      transactionUid: 'tx1',
      cardToken: TOKEN,
      installments: 1,
      acceptanceTerms: TERMS,
      acceptance: { endUserPolicy: true, personalDataAuth: true },
      delivery: DELIVERY,
      card: { cardLast4: '4242', cardExpMonth: 12, cardExpYear: 2030 },
    })

    expect(result.isOk()).toBe(true)
    const input = checkoutPayment.payTransaction.mock.calls[0]?.[0]
    if (!input) throw new Error('payTransaction was not called')
    expect(input.card).toEqual({ cardLast4: '4242', cardExpMonth: 12, cardExpYear: 2030 })
  })

  it('charges with the token and provider acceptance tokens only, never card fields', async () => {
    const { checkoutPayment, useCase } = setup()

    const result = await useCase.pay({
      transactionUid: 'tx1',
      cardToken: TOKEN,
      installments: 3,
      acceptanceTerms: TERMS,
      acceptance: { endUserPolicy: true, personalDataAuth: true },
      delivery: DELIVERY,
    })

    expect(result.isOk()).toBe(true)
    const input = checkoutPayment.payTransaction.mock.calls[0]?.[0]
    if (!input) throw new Error('payTransaction was not called')

    expect(Object.keys(input).sort()).toEqual(
      ['acceptance', 'card', 'cardToken', 'delivery', 'installments', 'transactionUid'].sort(),
    )
    expect(input.cardToken).toEqual(TOKEN)
    expect(input.installments).toBe(3)
    expect(input.acceptance).toEqual({
      acceptanceToken: 'eyJ.policy',
      acceptPersonalAuth: 'eyJ.personal',
    })
  })
})
