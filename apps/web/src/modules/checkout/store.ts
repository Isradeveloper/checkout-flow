import type { Result } from 'neverthrow'
import type { Commit, Module } from 'vuex'
import { toast } from 'vue-sonner'
import router from '@/app/router'
import { clearCart } from '@/modules/cart/usecases'
import type { Cart } from '@/modules/cart/domain/cart'
import type { CardBrand } from '@checkout-flow/validation'
import {
  EMPTY_ACCEPTANCE_STATE,
  isAcceptanceTermsFresh,
  type AcceptanceState,
  type AcceptanceTermKey,
  type AcceptanceTerms,
} from './domain/acceptance'
import type { CardPayMetadata, CardToken } from './domain/card-token'
import {
  brandFromValidCardNumber,
  createEmptyCardDraft,
  fromPersistedCardDraft,
  last4FromValidCardNumber,
  parseCardExpiry,
  type CardDraft,
  type CardFieldErrors,
} from './domain/card'
import {
  type CheckoutDraft,
  type CheckoutFormStep,
  type CheckoutStep,
} from './domain/checkout-draft'
import type { CheckoutResult } from './domain/checkout-result'
import {
  createEmptyDeliveryDraft,
  type DeliveryDraft,
  type DeliveryFieldErrors,
} from './domain/delivery'
import {
  CheckoutErrorCode,
  type CheckoutOrderConflictIssue,
} from './domain/errors/checkout.errors'
import { calculateCheckoutTotals } from '@checkout-flow/catalog'
import {
  clearCheckoutDraft,
  getAcceptanceTerms,
  getCheckoutDraft,
  placeOrderAndPay,
  saveCheckoutDraft,
  tokenizeCard,
  validateCardDraft,
  validateDeliveryDraft,
} from './usecases'

type CheckoutRootState = {
  cart: {
    cart: Cart
  }
}

export type { CheckoutDraft, CheckoutFormStep, CheckoutStep }

export type CheckoutState = {
  step: CheckoutStep
  formStep: CheckoutFormStep
  isModalOpen: boolean
  draft: CheckoutDraft
  /** Display-only hints from a previous session (never the full PAN). */
  cardLast4: string | null
  cardBrand: CardBrand | null
  deliveryErrors: DeliveryFieldErrors
  cardErrors: CardFieldErrors
  isDeliveryValid: boolean
  isCardValid: boolean
  result: CheckoutResult | null
  /** Cart/price/stock conflict from POST /orders — not a payment result. */
  orderConflictIssues: CheckoutOrderConflictIssue[] | null
  /** True while creating the pending order (before payment modal). */
  isSubmittingOrder: boolean
  /** Stable key for POST /orders across pay retries in the same summary session. */
  paymentIdempotencyKey: string | null
  /** Provider token for the validated card. In memory only; never persisted. */
  cardToken: CardToken | null
  isTokenizingCard: boolean
  /** Pre-signed acceptance tokens + PDF links shown on the summary. */
  acceptanceTerms: AcceptanceTerms | null
  isLoadingAcceptance: boolean
  acceptanceError: string | null
  /** Explicit checkbox consent for each contract. */
  acceptance: AcceptanceState
}

/** Card fields that are part of the provider token; changing them invalidates it. */
const TOKEN_BOUND_CARD_FIELDS: readonly (keyof CardDraft)[] = [
  'number',
  'holderName',
  'expiry',
  'cvv',
]

type DraftValidationCommits<TDraft> = {
  draft: string
  errors: string
  valid: string
  fallbackDraft: TDraft
}

function applyDraftValidation<TDraft, TFieldErrors>(
  commit: Commit,
  result: Result<TDraft, { fieldErrors: TFieldErrors }>,
  commits: DraftValidationCommits<TDraft>,
) {
  result.match(
    (draft) => {
      commit(commits.draft, draft)
      commit(commits.errors, {})
      commit(commits.valid, true)
    },
    (error) => {
      commit(commits.draft, commits.fallbackDraft)
      commit(commits.errors, error.fieldErrors)
      commit(commits.valid, false)
    },
  )
}

function emptyState(): CheckoutState {
  return {
    step: 'idle',
    formStep: 'delivery',
    isModalOpen: false,
    draft: {
      delivery: createEmptyDeliveryDraft(),
      card: createEmptyCardDraft(),
    },
    cardLast4: null,
    cardBrand: null,
    deliveryErrors: {},
    cardErrors: {},
    isDeliveryValid: false,
    isCardValid: false,
    result: null,
    orderConflictIssues: null,
    isSubmittingOrder: false,
    paymentIdempotencyKey: null,
    cardToken: null,
    isTokenizingCard: false,
    acceptanceTerms: null,
    isLoadingAcceptance: false,
    acceptanceError: null,
    acceptance: { ...EMPTY_ACCEPTANCE_STATE },
  }
}

function restoreStep(step: CheckoutStep): CheckoutStep {
  // Never revive mid-payment UI from sessionStorage.
  if (step === 'processing' || step === 'result') return 'summary'
  return step
}

/** PAN/CVV are never persisted, so a restored summary/form always starts with an empty card. */
function cardNeedsReentry(card: CardDraft): boolean {
  return !card.number.trim() || !card.cvv.trim()
}

function createInitialState(): CheckoutState {
  const snapshot = getCheckoutDraft.execute().unwrapOr(null)
  if (!snapshot) return emptyState()

  const delivery = snapshot.delivery
  const card = fromPersistedCardDraft(snapshot.card)

  const deliveryResult = validateDeliveryDraft.execute(delivery)
  const cardResult = validateCardDraft.execute(card)
  const step = restoreStep(snapshot.step)

  // After a reload the PAN/CVV are gone (session-only), so a restored summary
  // can never be paid as-is. Reopen the payment modal on the card step instead
  // of leaving the summary disabled with no explanation.
  const needsCardReentry = cardNeedsReentry(card)
  const reopenCardForm = needsCardReentry && (step === 'summary' || step === 'form')

  return {
    step,
    formStep: reopenCardForm ? 'card' : snapshot.formStep,
    isModalOpen:
      step === 'form' ? snapshot.isModalOpen || needsCardReentry : reopenCardForm,
    draft: { delivery, card },
    cardLast4: snapshot.card.last4,
    cardBrand: snapshot.card.brand,
    deliveryErrors: deliveryResult.isErr() ? deliveryResult.error.fieldErrors : {},
    cardErrors: cardResult.isErr() ? cardResult.error.fieldErrors : {},
    isDeliveryValid: deliveryResult.isOk(),
    isCardValid: cardResult.isOk(),
    result: null,
    orderConflictIssues: null,
    isSubmittingOrder: false,
    paymentIdempotencyKey: null,
    // Token and consent are session-only: a reload requires re-tokenizing the card.
    cardToken: null,
    isTokenizingCard: false,
    acceptanceTerms: null,
    isLoadingAcceptance: false,
    acceptanceError: null,
    acceptance: { ...EMPTY_ACCEPTANCE_STATE },
  }
}

function persistState(state: CheckoutState) {
  saveCheckoutDraft.execute({
    delivery: state.draft.delivery,
    card: state.draft.card,
    cardLast4: state.cardLast4,
    cardBrand: state.cardBrand,
    step: state.step,
    formStep: state.formStep,
    isModalOpen: state.isModalOpen,
  })
}

function catalogUpdatesFromIssues(
  issues: CheckoutOrderConflictIssue[] | null | undefined,
): { priceByUid: Map<string, number>; stockByUid: Map<string, number> } {
  const priceByUid = new Map<string, number>()
  const stockByUid = new Map<string, number>()

  for (const issue of issues ?? []) {
    if (!issue.productUid) continue

    if (
      issue.code === 'PRICE_MISMATCH' &&
      typeof issue.currentUnitPrice === 'number' &&
      Number.isFinite(issue.currentUnitPrice)
    ) {
      priceByUid.set(issue.productUid, issue.currentUnitPrice)
    }

    if (
      issue.code === 'INSUFFICIENT_STOCK' &&
      typeof issue.availableStock === 'number' &&
      Number.isFinite(issue.availableStock)
    ) {
      stockByUid.set(issue.productUid, Math.max(0, Math.floor(issue.availableStock)))
    }

    if (issue.code === 'PRODUCT_NOT_FOUND') {
      stockByUid.set(issue.productUid, 0)
    }
  }

  return { priceByUid, stockByUid }
}

export const checkoutModule: Module<CheckoutState, CheckoutRootState> = {
  namespaced: true,

  state: (): CheckoutState => createInitialState(),

  getters: {
    isDeliveryValid: (state) => state.isDeliveryValid,
    isCardValid: (state) => state.isCardValid,
    canContinue: (state) => state.isDeliveryValid && state.isCardValid,
    canPay: (state) =>
      state.isDeliveryValid &&
      state.cardToken !== null &&
      state.acceptanceTerms !== null &&
      state.acceptance.endUserPolicy &&
      state.acceptance.personalDataAuth,
    canAdvanceFormStep: (state) => {
      if (state.formStep === 'delivery') return state.isDeliveryValid
      return state.isCardValid
    },
    summaryTotals: (_state, _getters, rootState) =>
      calculateCheckoutTotals(rootState.cart.cart.totalAmount),
  },

  mutations: {
    reset(state) {
      Object.assign(state, emptyState())
    },
    setStep(state, step: CheckoutStep) {
      state.step = step
    },
    setFormStep(state, formStep: CheckoutFormStep) {
      state.formStep = formStep
    },
    setModalOpen(state, isModalOpen: boolean) {
      state.isModalOpen = isModalOpen
    },
    setDeliveryDraft(state, delivery: DeliveryDraft) {
      state.draft.delivery = delivery
    },
    setCardDraft(state, card: CardDraft) {
      state.draft.card = card
    },
    setCardLast4(state, cardLast4: string | null) {
      state.cardLast4 = cardLast4
    },
    setCardBrand(state, cardBrand: CardBrand | null) {
      state.cardBrand = cardBrand
    },
    setDeliveryErrors(state, deliveryErrors: DeliveryFieldErrors) {
      state.deliveryErrors = deliveryErrors
    },
    setCardErrors(state, cardErrors: CardFieldErrors) {
      state.cardErrors = cardErrors
    },
    setDeliveryValid(state, isDeliveryValid: boolean) {
      state.isDeliveryValid = isDeliveryValid
    },
    setCardValid(state, isCardValid: boolean) {
      state.isCardValid = isCardValid
    },
    setResult(state, result: CheckoutResult | null) {
      state.result = result
    },
    setOrderConflictIssues(state, issues: CheckoutOrderConflictIssue[] | null) {
      state.orderConflictIssues = issues
    },
    setSubmittingOrder(state, isSubmittingOrder: boolean) {
      state.isSubmittingOrder = isSubmittingOrder
    },
    setPaymentIdempotencyKey(state, paymentIdempotencyKey: string | null) {
      state.paymentIdempotencyKey = paymentIdempotencyKey
    },
    setCardToken(state, cardToken: CardToken | null) {
      state.cardToken = cardToken
    },
    setTokenizingCard(state, isTokenizingCard: boolean) {
      state.isTokenizingCard = isTokenizingCard
    },
    setAcceptanceTerms(state, acceptanceTerms: AcceptanceTerms | null) {
      state.acceptanceTerms = acceptanceTerms
    },
    setLoadingAcceptance(state, isLoadingAcceptance: boolean) {
      state.isLoadingAcceptance = isLoadingAcceptance
    },
    setAcceptanceError(state, acceptanceError: string | null) {
      state.acceptanceError = acceptanceError
    },
    setAcceptance(state, acceptance: AcceptanceState) {
      state.acceptance = acceptance
    },
  },

  actions: {
    openForm({ commit, state }) {
      commit('setStep', 'form')
      commit('setModalOpen', true)
      persistState(state)
    },
    /** Reopen the checkout modal on a given step without leaving summary. */
    editCheckout({ commit, state }, formStep: CheckoutFormStep = 'delivery') {
      // Never swap the visible step while the card is being tokenized.
      if (state.isTokenizingCard) return
      commit('setFormStep', formStep)
      commit('setModalOpen', true)
      if (state.step !== 'summary') {
        commit('setStep', 'form')
      }
      persistState(state)
    },
    async continueToSummary({ commit, state, getters, dispatch }) {
      if (!getters.canContinue || state.isTokenizingCard) return

      const cardSnapshot: CardDraft = { ...state.draft.card }

      commit('setTokenizingCard', true)
      const tokenized = await tokenizeCard.execute(cardSnapshot)
      commit('setTokenizingCard', false)

      if (tokenized.isErr()) {
        toast.error(tokenized.error.message)
        return
      }

      commit('setCardDraft', { ...cardSnapshot, number: '', cvv: '' })
      commit('setCardErrors', {})
      commit('setCardValid', false)
      commit('setCardToken', tokenized.value)
      commit('setModalOpen', false)
      commit('setStep', 'summary')
      if (!state.paymentIdempotencyKey) {
        commit('setPaymentIdempotencyKey', crypto.randomUUID())
      }
      persistState(state)
      dispatch('cart/open', undefined, { root: true })
    },
    /** Drop summary/form chrome but keep the draft (delivery + card). */
    leaveSummary({ commit, state }) {
      if (state.step !== 'summary' && state.step !== 'form') return
      commit('setModalOpen', false)
      commit('setStep', 'idle')
      persistState(state)
    },
    /** Leave summary and show the editable bag; draft stays intact. */
    backToBag({ dispatch }) {
      dispatch('leaveSummary')
      dispatch('cart/open', undefined, { root: true })
    },
    dismissOrderConflict({ commit }) {
      commit('setOrderConflictIssues', null)
    },
    reviewBagAfterConflict({ commit, state, dispatch }) {
      const { priceByUid, stockByUid } = catalogUpdatesFromIssues(state.orderConflictIssues)
      if (priceByUid.size > 0 || stockByUid.size > 0) {
        dispatch('cart/syncCatalog', { priceByUid, stockByUid }, { root: true })
      }
      commit('setOrderConflictIssues', null)
      dispatch('backToBag')
    },
    async requestPay({ commit, state, getters, dispatch, rootState }) {
      if (state.isSubmittingOrder || state.step === 'processing') return

      commit('setSubmittingOrder', true)

      if (!getters.canPay) {
        commit('setSubmittingOrder', false)
        toast.error('Complete delivery, confirm your card and accept the terms to pay')
        return
      }

      // ExternalGateway acceptance tokens are one-time per charge; bypass the TTL cache before paying.
      await dispatch('loadAcceptanceTerms', { forceRefresh: true })
      if (!state.acceptanceTerms) {
        commit('setSubmittingOrder', false)
        toast.error(state.acceptanceError ?? 'Payment terms are unavailable. Try again.')
        return
      }

      const idempotencyKey = state.paymentIdempotencyKey ?? crypto.randomUUID()
      if (!state.paymentIdempotencyKey) {
        commit('setPaymentIdempotencyKey', idempotencyKey)
      }

      // Snapshot everything the charge needs before the modal/state transitions below.
      const cardToken = state.cardToken
      const installments = state.draft.card.installments
      const acceptanceTerms = state.acceptanceTerms
      const acceptance: AcceptanceState = { ...state.acceptance }
      const delivery = state.draft.delivery
      // Masked metadata for the API record: last4 already derived from the valid PAN
      // in state; expiry parsed from the typed MM/YY. Never PAN/CVV.
      const expiry = parseCardExpiry(state.draft.card.expiry)
      const card: CardPayMetadata = {
        cardLast4:
          last4FromValidCardNumber(state.draft.card.number) ?? state.cardLast4,
        cardExpMonth: expiry.month,
        cardExpYear: expiry.year,
      }

      const payInput = {
        idempotencyKey,
        cart: rootState.cart.cart,
        delivery,
        cardToken,
      }

      commit('setResult', null)
      commit('setOrderConflictIssues', null)
      commit('setModalOpen', false)
      // commit('setSubmittingOrder', true) // Already done above

      const pending = await placeOrderAndPay.createPending(payInput)
      commit('setSubmittingOrder', false)

      if (pending.isErr()) {
        const error = pending.error
        if (error.code === CheckoutErrorCode.ORDER_CONFLICT) {
          const issues =
            error.issues.length > 0
              ? error.issues
              : [{ code: 'ORDER_CONFLICT', message: error.message }]

          commit('setOrderConflictIssues', issues)
          commit('setStep', 'summary')
          persistState(state)
          return
        }

        toast.error(error.message)
        commit('setStep', 'summary')
        persistState(state)
        return
      }

      // Only now open the payment modal — order exists and charge is in flight.
      commit('setStep', 'processing')

      const result = await placeOrderAndPay.pay({
        transactionUid: pending.value.transactionUid,
        cardToken,
        installments,
        acceptanceTerms,
        acceptance,
        delivery,
        card,
      })

      if (result.isErr()) {
        toast.error(result.error.message)
        commit('setResult', null)
        commit('setAcceptanceTerms', null)
        commit('setPaymentIdempotencyKey', crypto.randomUUID())
        commit('setStep', 'summary')
        persistState(state)
        return
      }

      commit('setResult', result.value)

      if (result.value.status === 'APPROVED') {
        // The token has been spent on a successful charge; drop it and the consent flags.
        commit('setCardToken', null)
        commit('setAcceptance', { ...EMPTY_ACCEPTANCE_STATE })
        commit('setPaymentIdempotencyKey', null)
        commit('setStep', 'result')
        dispatch('cart/close', undefined, { root: true })
        void dispatch('products/loadAll', undefined, { root: true })
      } else {
        // Decline/error: keep card + payment idempotency; 
        // spent acceptance tokens must be refetched by the next 'requestPay' call via 'forceRefresh'.
        commit('setStep', 'result')
      }

      persistState(state)
    },
    retryAfterDecline({ commit, state, dispatch }) {
      if (state.result?.status === 'APPROVED') return
      commit('setResult', null)
      commit('setStep', 'summary')
      commit('setModalOpen', false)
      persistState(state)
      dispatch('cart/open', undefined, { root: true })
    },
    dismissResult({ dispatch }) {
      dispatch('backToShop')
    },
    async backToShop({ commit, state, dispatch }) {
      const approved = state.result?.status === 'APPROVED'

      if (approved) {
        clearCart.execute().match(
          (cart) => {
            commit('cart/setCart', cart, { root: true })
          },
          (error) => {
            toast.error(error.message)
          },
        )
        clearCheckoutDraft.execute()
        commit('reset')
      } else {
        commit('setResult', null)
        commit('setModalOpen', false)
        commit('setStep', 'idle')
        persistState(state)
      }

      dispatch('cart/close', undefined, { root: true })
      await router.push({ name: 'store' })
    },
    closeModal({ commit, state }) {
      // Tokenization is in flight: the modal must stay open until it resolves.
      if (state.isTokenizingCard) return
      commit('setModalOpen', false)
      // Leaving summary edit keeps the summary backdrop; only abandon from form → idle.
      if (state.step === 'form') {
        commit('setStep', 'idle')
      }
      persistState(state)
    },
    nextFormStep({ commit, state, getters }) {
      if (state.formStep !== 'delivery' || !getters.canAdvanceFormStep) return
      commit('setFormStep', 'card')
      persistState(state)
    },
    previousFormStep({ commit, state }) {
      if (state.formStep !== 'card') return
      commit('setFormStep', 'delivery')
      persistState(state)
    },
    updateDelivery({ commit, state }, patch: Partial<DeliveryDraft>) {
      const next: DeliveryDraft = {
        ...state.draft.delivery,
        ...patch,
      }

      applyDraftValidation(commit, validateDeliveryDraft.execute(next), {
        draft: 'setDeliveryDraft',
        errors: 'setDeliveryErrors',
        valid: 'setDeliveryValid',
        fallbackDraft: next,
      })
      persistState(state)
    },
    updateCard({ commit, state }, patch: Partial<CardDraft>) {
      const next: CardDraft = {
        ...state.draft.card,
        ...patch,
      }

      // The token was created from the previous card data; it no longer matches.
      if (TOKEN_BOUND_CARD_FIELDS.some((field) => field in patch)) {
        commit('setCardToken', null)
      }

      // Only replace restored hints once the user finishes a valid PAN.
      if ('number' in patch) {
        const derivedLast4 = last4FromValidCardNumber(next.number)
        if (derivedLast4) commit('setCardLast4', derivedLast4)
        const derivedBrand = brandFromValidCardNumber(next.number)
        if (derivedBrand) commit('setCardBrand', derivedBrand)
      }

      applyDraftValidation(commit, validateCardDraft.execute(next), {
        draft: 'setCardDraft',
        errors: 'setCardErrors',
        valid: 'setCardValid',
        fallbackDraft: next,
      })
      persistState(state)
    },
    clearDraft({ commit }) {
      clearCheckoutDraft.execute()
      commit('reset')
    },
    /** Loads pre-signed acceptance terms; reuses cached ones while they are fresh. */
    async loadAcceptanceTerms(
      { commit, state },
      options?: { forceRefresh?: boolean },
    ) {
      commit('setLoadingAcceptance', true)
      commit('setAcceptanceError', null)

      const result = await getAcceptanceTerms.execute({
        cached: state.acceptanceTerms,
        now: Date.now(),
        forceRefresh: options?.forceRefresh ?? false,
      })

      commit('setLoadingAcceptance', false)
      result.match(
        (terms) => {
          commit('setAcceptanceTerms', terms)
        },
        (error) => {
          commit('setAcceptanceTerms', null)
          commit('setAcceptanceError', error.message)
        },
      )
    },
    setTermAccepted({ commit, state }, payload: { term: AcceptanceTermKey; accepted: boolean }) {
      commit('setAcceptance', { ...state.acceptance, [payload.term]: payload.accepted })
    },
  },
}
