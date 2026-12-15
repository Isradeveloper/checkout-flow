import { err, errAsync, ok, okAsync } from 'neverthrow'
import { createStore } from 'vuex'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Cart, CartItem } from '@/modules/cart/domain/cart'
import { Product } from '@/modules/products/domain/product'
import { createEmptyCardDraft } from './domain/card'
import { createEmptyDeliveryDraft } from './domain/delivery'
import { checkoutPaymentFailed } from './domain/errors/checkout.errors'
import { EMPTY_ACCEPTANCE_STATE } from './domain/acceptance'

const mocks = vi.hoisted(() => ({
  getCheckoutDraft: vi.fn(),
  saveCheckoutDraft: vi.fn(),
  clearCheckoutDraft: vi.fn(),
  validateDeliveryDraft: vi.fn(),
  validateCardDraft: vi.fn(),
  tokenizeCard: vi.fn(),
  getAcceptanceTerms: vi.fn(),
  placeCreatePending: vi.fn(),
  placePay: vi.fn(),
}))

vi.mock('./usecases', () => ({
  getCheckoutDraft: { execute: mocks.getCheckoutDraft },
  saveCheckoutDraft: { execute: mocks.saveCheckoutDraft },
  clearCheckoutDraft: { execute: mocks.clearCheckoutDraft },
  validateDeliveryDraft: { execute: mocks.validateDeliveryDraft },
  validateCardDraft: { execute: mocks.validateCardDraft },
  tokenizeCard: { execute: mocks.tokenizeCard },
  getAcceptanceTerms: { execute: mocks.getAcceptanceTerms },
  placeOrderAndPay: {
    createPending: mocks.placeCreatePending,
    pay: mocks.placePay,
  },
}))

const { toastErrorMock, toastSuccessMock } = vi.hoisted(() => ({
  toastErrorMock: vi.fn(),
  toastSuccessMock: vi.fn(),
}))

vi.mock('vue-sonner', () => ({
  toast: { error: toastErrorMock, success: toastSuccessMock },
}))

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn().mockResolvedValue(undefined) }))
vi.mock('@/app/router', () => ({
  default: { push: pushMock },
}))

import { checkoutModule } from './store'

const VALID_CARD_NUMBER = '4111111111111111'

function validDelivery() {
  return ok({
    ...createEmptyDeliveryDraft(),
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'ada@example.com',
    phone: '+573001234567',
    identificationTypeCode: 'CC',
    identificationNumber: '1234567890',
    address: 'Calle 1',
    city: 'Bogotá',
    country: 'CO',
  })
}

function validCard() {
  return ok({
    number: VALID_CARD_NUMBER,
    holderName: 'Ada Lovelace',
    expiry: '12/35',
    cvv: '123',
    installments: 1,
  })
}

function sampleProduct(uid = 'uid-1', price = 1000, stock = 5): Product {
  return new Product(1, uid, 'SKU-1', 'Tote', 'Desc', price, stock, [])
}

function expiresSoonTerms() {
  return {
    endUserPolicy: { acceptanceToken: 'acc-1', permalink: 'https://external-gateway.example/p.pdf' },
    personalDataAuth: { acceptanceToken: 'auth-1', permalink: 'https://external-gateway.example/a.pdf' },
    fetchedAt: Date.now(),
  }
}

function makeStore(opts: { cartItems?: CartItem[]; products?: Product[] } = {}) {
  const cart = new Cart(opts.cartItems ?? [new CartItem('uid-1', 'SKU-1', 'Tote', 1000, '', 2, 10)])
  return createStore({
    modules: {
      checkout: checkoutModule,
      cart: { state: () => ({ cart, isOpen: false }), actions: { open: vi.fn(), close: vi.fn() }, mutations: { setCart: vi.fn() } },
      products: { state: () => ({ items: opts.products ?? [sampleProduct()] }), actions: { loadAll: vi.fn() } },
    },
  })
}

function readyToPay(store: ReturnType<typeof makeStore>) {
  store.commit('checkout/setDeliveryValid', true)
  store.commit('checkout/setCardToken', { id: 'tok_abc' })
  store.commit('checkout/setAcceptanceTerms', expiresSoonTerms())
  store.commit('checkout/setAcceptance', { endUserPolicy: true, personalDataAuth: true })
  store.commit('checkout/setStep', 'summary')
}

describe('checkout store — initial state', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getCheckoutDraft.mockReturnValue(ok(null))
    mocks.validateDeliveryDraft.mockReturnValue(validDelivery())
    mocks.validateCardDraft.mockReturnValue(validCard())
  })

  it('starts empty when there is no persisted draft', () => {
    const store = makeStore()
    const state = store.state.checkout
    expect(state.step).toBe('idle')
    expect(state.formStep).toBe('delivery')
    expect(state.draft.delivery.firstName).toBe('')
    expect(state.draft.card.installments).toBe(1)
    expect(state.acceptance).toEqual(EMPTY_ACCEPTANCE_STATE)
  })

  it('restores a draft and never revives processing/result steps', () => {
    mocks.getCheckoutDraft.mockReturnValue(
      ok({
        delivery: { ...validDelivery()._unsafeUnwrap(), state: null, zip: null },
        card: {
          holderName: 'Ada Lovelace',
          expiry: '12/35',
          last4: '1111',
          brand: 'visa',
          installments: 3,
        },
        step: 'processing',
        formStep: 'card',
        isModalOpen: true,
      }),
    )
    const store = makeStore()
    const state = store.state.checkout
    expect(state.step).toBe('summary')
    expect(state.formStep).toBe('card')
    // PAN/CVV are session-only: the card is empty after a reload, so reopen the
    // payment modal on the card step instead of stranding the summary.
    expect(state.isModalOpen).toBe(true)
    expect(state.cardLast4).toBe('1111')
    expect(state.cardBrand).toBe('visa')
    expect(state.isDeliveryValid).toBe(true)
    expect(state.draft.card.number).toBe('')
    expect(state.draft.card.cvv).toBe('')
  })

  it('reopens the payment modal on the card step when restoring a summary with an empty card', () => {
    mocks.getCheckoutDraft.mockReturnValue(
      ok({
        delivery: { ...validDelivery()._unsafeUnwrap(), state: null, zip: null },
        card: {
          holderName: 'Ada Lovelace',
          expiry: '12/35',
          last4: '1111',
          brand: 'visa',
          installments: 1,
        },
        step: 'summary',
        formStep: 'delivery',
        isModalOpen: false,
      }),
    )
    const store = makeStore()
    const state = store.state.checkout
    expect(state.step).toBe('summary')
    expect(state.formStep).toBe('card')
    expect(state.isModalOpen).toBe(true)
    expect(state.cardToken).toBeNull()
  })

  it('keeps the form step and modal open when restoring a form draft', () => {
    mocks.getCheckoutDraft.mockReturnValue(
      ok({
        delivery: { ...validDelivery()._unsafeUnwrap(), state: null, zip: null },
        card: {
          holderName: 'Ada Lovelace',
          expiry: '12/35',
          last4: null,
          brand: null,
          installments: 1,
        },
        step: 'form',
        formStep: 'delivery',
        isModalOpen: true,
      }),
    )
    const store = makeStore()
    expect(store.state.checkout.step).toBe('form')
    expect(store.state.checkout.isModalOpen).toBe(true)
  })

  it('marks drafts invalid when restored values fail validation', () => {
    mocks.validateDeliveryDraft.mockReturnValue(err({ fieldErrors: { email: 'Bad' } }))
    mocks.getCheckoutDraft.mockReturnValue(
      ok({
        delivery: { ...createEmptyDeliveryDraft() },
        card: { holderName: '', expiry: '', last4: null, brand: null, installments: 1 },
        step: 'idle',
        formStep: 'delivery',
        isModalOpen: false,
      }),
    )
    const store = makeStore()
    expect(store.state.checkout.isDeliveryValid).toBe(false)
    expect(store.state.checkout.deliveryErrors.email).toBe('Bad')
  })
})

describe('checkout store — getters', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getCheckoutDraft.mockReturnValue(ok(null))
    mocks.validateDeliveryDraft.mockReturnValue(validDelivery())
    mocks.validateCardDraft.mockReturnValue(validCard())
  })

  it('canAdvanceFormStep follows the current step validity', () => {
    const store = makeStore()
    store.commit('checkout/setFormStep', 'delivery')
    expect(store.getters['checkout/canAdvanceFormStep']).toBe(false)
    store.commit('checkout/setDeliveryValid', true)
    expect(store.getters['checkout/canAdvanceFormStep']).toBe(true)
    store.commit('checkout/setFormStep', 'card')
    expect(store.getters['checkout/canAdvanceFormStep']).toBe(false)
    store.commit('checkout/setCardValid', true)
    expect(store.getters['checkout/canAdvanceFormStep']).toBe(true)
  })

  it('canPay requires delivery, token, terms and both acceptances', () => {
    const store = makeStore()
    expect(store.getters['checkout/canPay']).toBe(false)
    readyToPay(store)
    expect(store.getters['checkout/canPay']).toBe(true)
    store.commit('checkout/setAcceptance', { endUserPolicy: true, personalDataAuth: false })
    expect(store.getters['checkout/canPay']).toBe(false)
  })

  it('summaryTotals derives from the root cart total', () => {
    const store = makeStore()
    expect(store.getters['checkout/summaryTotals']).toBeDefined()
  })
})

describe('checkout store — form flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getCheckoutDraft.mockReturnValue(ok(null))
    mocks.validateDeliveryDraft.mockReturnValue(validDelivery())
    mocks.validateCardDraft.mockReturnValue(validCard())
  })

  it('openForm opens the modal on the form step and persists', async () => {
    const store = makeStore()
    await store.dispatch('checkout/openForm')
    expect(store.state.checkout.step).toBe('form')
    expect(store.state.checkout.isModalOpen).toBe(true)
    expect(mocks.saveCheckoutDraft).toHaveBeenCalled()
  })

  it('editCheckout stays on summary when already there', async () => {
    const store = makeStore()
    store.commit('checkout/setStep', 'summary')
    await store.dispatch('checkout/editCheckout', 'card')
    expect(store.state.checkout.step).toBe('summary')
    expect(store.state.checkout.formStep).toBe('card')
    expect(store.state.checkout.isModalOpen).toBe(true)
  })

  it('editCheckout moves to form when not on summary', async () => {
    const store = makeStore()
    await store.dispatch('checkout/editCheckout')
    expect(store.state.checkout.step).toBe('form')
    expect(store.state.checkout.formStep).toBe('delivery')
  })

  it('nextFormStep advances only with a valid delivery', async () => {
    const store = makeStore()
    await store.dispatch('checkout/nextFormStep')
    expect(store.state.checkout.formStep).toBe('delivery')
    store.commit('checkout/setDeliveryValid', true)
    await store.dispatch('checkout/nextFormStep')
    expect(store.state.checkout.formStep).toBe('card')
  })

  it('previousFormStep goes back only from card', async () => {
    const store = makeStore()
    await store.dispatch('checkout/previousFormStep')
    expect(store.state.checkout.formStep).toBe('delivery')
    store.commit('checkout/setFormStep', 'card')
    await store.dispatch('checkout/previousFormStep')
    expect(store.state.checkout.formStep).toBe('delivery')
  })

  it('updateDelivery validates and commits errors or the clean draft', async () => {
    const store = makeStore()
    await store.dispatch('checkout/updateDelivery', { firstName: 'Ada' })
    expect(store.state.checkout.isDeliveryValid).toBe(true)
    expect(store.state.checkout.deliveryErrors).toEqual({})

    mocks.validateDeliveryDraft.mockReturnValue(err({ fieldErrors: { email: 'Invalid' } }))
    await store.dispatch('checkout/updateDelivery', { email: 'nope' })
    expect(store.state.checkout.isDeliveryValid).toBe(false)
    expect(store.state.checkout.deliveryErrors.email).toBe('Invalid')
    expect(store.state.checkout.draft.delivery.email).toBe('nope')
  })

  it('updateCard invalidates the token on bound fields and derives hints from a valid PAN', async () => {
    const store = makeStore()
    store.commit('checkout/setCardToken', { id: 'tok_old' })
    await store.dispatch('checkout/updateCard', { number: VALID_CARD_NUMBER })
    expect(store.state.checkout.cardToken).toBeNull()
    expect(store.state.checkout.cardLast4).toBe('1111')
    expect(store.state.checkout.cardBrand).toBeTruthy()
    expect(store.state.checkout.isCardValid).toBe(true)
  })

  it('updateCard with a partial PAN keeps previous hints and validates errors', async () => {
    mocks.validateCardDraft.mockReturnValue(err({ fieldErrors: { number: 'Invalid' } }))
    const store = makeStore()
    store.commit('checkout/setCardLast4', '9999')
    await store.dispatch('checkout/updateCard', { number: '4111' })
    expect(store.state.checkout.cardLast4).toBe('9999')
    expect(store.state.checkout.cardErrors.number).toBe('Invalid')
    expect(store.state.checkout.isCardValid).toBe(false)
  })

  it('updateCard without bound fields keeps the token', async () => {
    const store = makeStore()
    store.commit('checkout/setCardToken', { id: 'tok_keep' })
    await store.dispatch('checkout/updateCard', { installments: 3 })
    expect(store.state.checkout.cardToken).toEqual({ id: 'tok_keep' })
  })

  it('closeModal from form returns to idle; from summary it stays', async () => {
    const store = makeStore()
    store.commit('checkout/setStep', 'form')
    store.commit('checkout/setModalOpen', true)
    await store.dispatch('checkout/closeModal')
    expect(store.state.checkout.step).toBe('idle')
    expect(store.state.checkout.isModalOpen).toBe(false)

    store.commit('checkout/setStep', 'summary')
    store.commit('checkout/setModalOpen', true)
    await store.dispatch('checkout/closeModal')
    expect(store.state.checkout.step).toBe('summary')
  })

  it('closeModal is a no-op while the card is tokenizing', async () => {
    const store = makeStore()
    store.commit('checkout/setStep', 'form')
    store.commit('checkout/setModalOpen', true)
    store.commit('checkout/setTokenizingCard', true)

    await store.dispatch('checkout/closeModal')

    expect(store.state.checkout.isModalOpen).toBe(true)
    expect(store.state.checkout.step).toBe('form')
  })

  it('editCheckout is a no-op while the card is tokenizing', async () => {
    const store = makeStore()
    store.commit('checkout/setStep', 'summary')
    store.commit('checkout/setTokenizingCard', true)

    await store.dispatch('checkout/editCheckout', 'card')

    expect(store.state.checkout.formStep).toBe('delivery')
    expect(store.state.checkout.isModalOpen).toBe(false)
  })

  it('leaveSummary only acts from summary/form', async () => {
    const store = makeStore()
    await store.dispatch('checkout/leaveSummary')
    expect(store.state.checkout.step).toBe('idle')
    store.commit('checkout/setStep', 'form')
    await store.dispatch('checkout/leaveSummary')
    expect(store.state.checkout.step).toBe('idle')
    expect(store.state.checkout.isModalOpen).toBe(false)
  })

  it('backToBag leaves summary and opens the bag', async () => {
    const store = makeStore()
    store.commit('checkout/setStep', 'summary')
    await store.dispatch('checkout/backToBag')
    expect(store.state.checkout.step).toBe('idle')
  })

  it('clearDraft clears persistence and resets state', async () => {
    const store = makeStore()
    store.commit('checkout/setStep', 'summary')
    await store.dispatch('checkout/clearDraft')
    expect(mocks.clearCheckoutDraft).toHaveBeenCalledOnce()
    expect(store.state.checkout.step).toBe('idle')
  })

  it('setTermAccepted merges a single flag', () => {
    const store = makeStore()
    store.dispatch('checkout/setTermAccepted', { term: 'endUserPolicy', accepted: true })
    expect(store.state.checkout.acceptance.endUserPolicy).toBe(true)
    expect(store.state.checkout.acceptance.personalDataAuth).toBe(false)
  })
})

describe('checkout store — tokenize + pay', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getCheckoutDraft.mockReturnValue(ok(null))
    mocks.validateDeliveryDraft.mockReturnValue(validDelivery())
    mocks.validateCardDraft.mockReturnValue(validCard())
  })

  it('continueToSummary tokenizes, scrubs PAN/CVV and moves to summary', async () => {
    mocks.tokenizeCard.mockReturnValue(okAsync({ id: 'tok_new' }))
    const store = makeStore()
    store.commit('checkout/setDeliveryValid', true)
    store.commit('checkout/setCardValid', true)
    store.commit('checkout/setCardDraft', { ...createEmptyCardDraft(), number: VALID_CARD_NUMBER, cvv: '123', holderName: 'Ada Lovelace', expiry: '12/35' })

    await store.dispatch('checkout/continueToSummary')

    expect(store.state.checkout.step).toBe('summary')
    expect(store.state.checkout.cardToken).toEqual({ id: 'tok_new' })
    expect(store.state.checkout.draft.card.number).toBe('')
    expect(store.state.checkout.draft.card.cvv).toBe('')
    expect(store.state.checkout.isCardValid).toBe(false)
    expect(store.state.checkout.paymentIdempotencyKey).toBeTruthy()
  })

  it('continueToSummary toasts and stays when tokenization fails', async () => {
    mocks.tokenizeCard.mockReturnValue(errAsync({ code: 'CHECKOUT_CARD_TOKENIZATION_FAILED', message: 'Verify your card' }))
    const store = makeStore()
    store.commit('checkout/setDeliveryValid', true)
    store.commit('checkout/setCardValid', true)

    await store.dispatch('checkout/continueToSummary')

    expect(store.state.checkout.step).not.toBe('summary')
    expect(toastErrorMock).toHaveBeenCalledWith('Verify your card')
  })

  it('continueToSummary is a no-op without both valid forms', async () => {
    mocks.tokenizeCard.mockReturnValue(okAsync({ id: 'tok_x' }))
    const store = makeStore()
    await store.dispatch('checkout/continueToSummary')
    expect(mocks.tokenizeCard).not.toHaveBeenCalled()
  })

  it('loadAcceptanceTerms stores terms on success and the error on failure', async () => {
    const terms = expiresSoonTerms()
    mocks.getAcceptanceTerms.mockReturnValue(okAsync(terms))
    const store = makeStore()
    await store.dispatch('checkout/loadAcceptanceTerms')
    expect(store.state.checkout.acceptanceTerms).toEqual(terms)
    expect(store.state.checkout.isLoadingAcceptance).toBe(false)

    mocks.getAcceptanceTerms.mockReturnValue(
      errAsync({ code: 'CHECKOUT_ACCEPTANCE_UNAVAILABLE', message: 'Terms down' }),
    )
    await store.dispatch('checkout/loadAcceptanceTerms', { forceRefresh: true })
    expect(store.state.checkout.acceptanceTerms).toBeNull()
    expect(store.state.checkout.acceptanceError).toBe('Terms down')
  })

  it('requestPay happy path: creates order, pays, clears token and consent', async () => {
    mocks.getAcceptanceTerms.mockReturnValue(okAsync(expiresSoonTerms()))
    mocks.placeCreatePending.mockReturnValue(
      okAsync({ orderUid: 'o1', orderNumber: 'ORD-1', transactionUid: 'tx1' }),
    )
    mocks.placePay.mockReturnValue(
      okAsync({ status: 'APPROVED', transactionNumber: 'tx1', orderNumber: 'ORD-1', message: 'Payment approved' }),
    )
    const store = makeStore()
    readyToPay(store)

    await store.dispatch('checkout/requestPay')

    expect(store.state.checkout.step).toBe('result')
    expect(store.state.checkout.result?.status).toBe('APPROVED')
    expect(store.state.checkout.cardToken).toBeNull()
    expect(store.state.checkout.acceptance).toEqual(EMPTY_ACCEPTANCE_STATE)
    expect(store.state.checkout.paymentIdempotencyKey).toBeNull()
  })

  it('requestPay with a decline keeps card token and idempotency', async () => {
    mocks.getAcceptanceTerms.mockReturnValue(okAsync(expiresSoonTerms()))
    mocks.placeCreatePending.mockReturnValue(
      okAsync({ orderUid: 'o1', orderNumber: 'ORD-1', transactionUid: 'tx1' }),
    )
    mocks.placePay.mockReturnValue(
      okAsync({ status: 'DECLINED', transactionNumber: 'tx1', orderNumber: 'ORD-1', message: 'Payment declined' }),
    )
    const store = makeStore()
    readyToPay(store)
    store.commit('checkout/setPaymentIdempotencyKey', 'idem-key-1')

    await store.dispatch('checkout/requestPay')

    expect(store.state.checkout.step).toBe('result')
    expect(store.state.checkout.result?.status).toBe('DECLINED')
    expect(store.state.checkout.cardToken).toEqual({ id: 'tok_abc' })
    expect(store.state.checkout.paymentIdempotencyKey).toBe('idem-key-1')
  })

  it('requestPay blocks when canPay is false', async () => {
    const store = makeStore()
    await store.dispatch('checkout/requestPay')
    expect(mocks.placeCreatePending).not.toHaveBeenCalled()
    expect(toastErrorMock).toHaveBeenCalled()
    expect(store.state.checkout.isSubmittingOrder).toBe(false)
  })

  it('requestPay aborts when acceptance terms cannot be loaded', async () => {
    mocks.getAcceptanceTerms.mockReturnValue(
      errAsync({ code: 'CHECKOUT_ACCEPTANCE_UNAVAILABLE', message: 'Unavailable' }),
    )
    const store = makeStore()
    readyToPay(store)
    await store.dispatch('checkout/requestPay')
    expect(mocks.placeCreatePending).not.toHaveBeenCalled()
    expect(toastErrorMock).toHaveBeenCalledWith('Unavailable')
  })

  it('requestPay surfaces order conflicts on the summary for review', async () => {
    mocks.getAcceptanceTerms.mockReturnValue(okAsync(expiresSoonTerms()))
    mocks.placeCreatePending.mockReturnValue(
      errAsync({
        code: 'CHECKOUT_ORDER_CONFLICT',
        message: 'Cart changed',
        issues: [
          { code: 'PRICE_MISMATCH', message: 'Changed', productUid: 'uid-1', currentUnitPrice: 1500 },
          { code: 'INSUFFICIENT_STOCK', message: 'Low', productUid: 'uid-1', availableStock: 1 },
          { code: 'NO_UID', message: 'skip' },
        ],
      }),
    )
    const store = makeStore()
    readyToPay(store)
    await store.dispatch('checkout/requestPay')

    expect(store.state.checkout.step).toBe('summary')
    expect(store.state.checkout.orderConflictIssues).toHaveLength(3)

    await store.dispatch('checkout/reviewBagAfterConflict')
    expect(store.state.checkout.orderConflictIssues).toBeNull()
  })

  it('requestPay toasts generic order errors and returns to summary', async () => {
    mocks.getAcceptanceTerms.mockReturnValue(okAsync(expiresSoonTerms()))
    mocks.placeCreatePending.mockReturnValue(errAsync(checkoutPaymentFailed('Order failed')))
    const store = makeStore()
    readyToPay(store)
    await store.dispatch('checkout/requestPay')
    expect(toastErrorMock).toHaveBeenCalledWith('Order failed')
    expect(store.state.checkout.step).toBe('summary')
  })

  it('requestPaypay failure toasts and rotates the idempotency key', async () => {
    mocks.getAcceptanceTerms.mockReturnValue(okAsync(expiresSoonTerms()))
    mocks.placeCreatePending.mockReturnValue(
      okAsync({ orderUid: 'o1', orderNumber: 'ORD-1', transactionUid: 'tx1' }),
    )
    mocks.placePay.mockReturnValue(errAsync(checkoutPaymentFailed('Gateway down')))
    const store = makeStore()
    readyToPay(store)
    const before = store.state.checkout.paymentIdempotencyKey

    await store.dispatch('checkout/requestPay')

    expect(toastErrorMock).toHaveBeenCalledWith('Gateway down')
    expect(store.state.checkout.step).toBe('summary')
    expect(store.state.checkout.acceptanceTerms).toBeNull()
    expect(store.state.checkout.paymentIdempotencyKey).not.toBe(before)
  })

  it('dismissOrderConflict clears the issues', async () => {
    const store = makeStore()
    store.commit('checkout/setOrderConflictIssues', [{ code: 'X', message: 'm' }])
    await store.dispatch('checkout/dismissOrderConflict')
    expect(store.state.checkout.orderConflictIssues).toBeNull()
  })

  it('retryAfterDecline resets to summary unless approved', async () => {
    const store = makeStore()
    store.commit('checkout/setResult', { status: 'DECLINED', transactionNumber: 't', orderNumber: null, message: 'No' })
    store.commit('checkout/setStep', 'result')
    await store.dispatch('checkout/retryAfterDecline')
    expect(store.state.checkout.result).toBeNull()
    expect(store.state.checkout.step).toBe('summary')

    store.commit('checkout/setResult', { status: 'APPROVED', transactionNumber: 't', orderNumber: 'ORD-1', message: 'ok' })
    store.commit('checkout/setStep', 'result')
    await store.dispatch('checkout/retryAfterDecline')
    expect(store.state.checkout.result?.status).toBe('APPROVED')
  })

  it('backToShop after approval clears cart + draft and resets; after decline only resets result', async () => {
    const store = makeStore()
    store.commit('checkout/setResult', { status: 'APPROVED', transactionNumber: 't', orderNumber: 'ORD-1', message: 'ok' })
    await store.dispatch('checkout/backToShop')
    expect(mocks.clearCheckoutDraft).toHaveBeenCalled()
    expect(store.state.checkout.result).toBeNull()
    expect(pushMock).toHaveBeenCalledWith({ name: 'store' })

    vi.clearAllMocks()
    mocks.getCheckoutDraft.mockReturnValue(ok(null))
    mocks.validateDeliveryDraft.mockReturnValue(validDelivery())
    mocks.validateCardDraft.mockReturnValue(validCard())
    const store2 = makeStore()
    store2.commit('checkout/setResult', { status: 'DECLINED', transactionNumber: 't', orderNumber: null, message: 'no' })
    await store2.dispatch('checkout/backToShop')
    expect(store2.state.checkout.result).toBeNull()
    expect(store2.state.checkout.step).toBe('idle')
  })

  it('dismissResult delegates to backToShop', async () => {
    const store = makeStore()
    store.commit('checkout/setResult', { status: 'DECLINED', transactionNumber: 't', orderNumber: null, message: 'no' })
    await store.dispatch('checkout/dismissResult')
    expect(store.state.checkout.step).toBe('idle')
  })
})
