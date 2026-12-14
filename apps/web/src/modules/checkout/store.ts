import type { Result } from 'neverthrow'
import type { Commit, Module } from 'vuex'
import { toast } from 'vue-sonner'
import router from '@/app/router'
import { clearCart } from '@/modules/cart/usecases'
import type { Cart } from '@/modules/cart/domain/cart'
import type { CardBrand } from '@checkout-flow/validation'
import {
  brandFromValidCardNumber,
  createEmptyCardDraft,
  fromPersistedCardDraft,
  last4FromValidCardNumber,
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
  getCheckoutDraft,
  placeOrderAndPay,
  saveCheckoutDraft,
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
}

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
  }
}

function restoreStep(step: CheckoutStep): CheckoutStep {
  // Never revive mid-payment UI from sessionStorage.
  if (step === 'processing' || step === 'result') return 'summary'
  return step
}

function createInitialState(): CheckoutState {
  const snapshot = getCheckoutDraft.execute().unwrapOr(null)
  if (!snapshot) return emptyState()

  const delivery = snapshot.delivery
  const card = fromPersistedCardDraft(snapshot.card)

  const deliveryResult = validateDeliveryDraft.execute(delivery)
  const cardResult = validateCardDraft.execute(card)
  const step = restoreStep(snapshot.step)

  return {
    step,
    formStep: snapshot.formStep,
    isModalOpen: step === 'form' ? snapshot.isModalOpen : false,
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

export const checkoutModule: Module<CheckoutState, CheckoutRootState> = {
  namespaced: true,

  state: (): CheckoutState => createInitialState(),

  getters: {
    isDeliveryValid: (state) => state.isDeliveryValid,
    isCardValid: (state) => state.isCardValid,
    canContinue: (state) => state.isDeliveryValid && state.isCardValid,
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
  },

  actions: {
    openForm({ commit, state }) {
      commit('setStep', 'form')
      commit('setModalOpen', true)
      persistState(state)
    },
    /** Reopen the checkout modal on a given step without leaving summary. */
    editCheckout({ commit, state }, formStep: CheckoutFormStep = 'delivery') {
      commit('setFormStep', formStep)
      commit('setModalOpen', true)
      if (state.step !== 'summary') {
        commit('setStep', 'form')
      }
      persistState(state)
    },
    continueToSummary({ commit, state, getters, dispatch }) {
      if (!getters.canContinue) return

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
    reviewBagAfterConflict({ commit, dispatch }) {
      commit('setOrderConflictIssues', null)
      dispatch('backToBag')
    },
    async requestPay({ commit, state, getters, dispatch, rootState }) {
      if (
        state.isSubmittingOrder ||
        state.step === 'processing' ||
        !getters.canContinue ||
        state.draft.card.number.trim() === ''
      ) {
        if (!getters.canContinue || state.draft.card.number.trim() === '') {
          toast.error('Enter a valid card before paying')
        }
        return
      }

      const idempotencyKey = state.paymentIdempotencyKey ?? crypto.randomUUID()
      if (!state.paymentIdempotencyKey) {
        commit('setPaymentIdempotencyKey', idempotencyKey)
      }

      const cardSnapshot = { ...state.draft.card }
      const payInput = {
        idempotencyKey,
        cart: rootState.cart.cart,
        delivery: state.draft.delivery,
        card: cardSnapshot,
      }

      commit('setResult', null)
      commit('setOrderConflictIssues', null)
      commit('setModalOpen', false)
      commit('setSubmittingOrder', true)

      const pending = await placeOrderAndPay.createPending(payInput)
      commit('setSubmittingOrder', false)

      if (pending.isErr()) {
        const error = pending.error
        if (error.code === CheckoutErrorCode.ORDER_CONFLICT) {
          commit(
            'setOrderConflictIssues',
            error.issues.length > 0
              ? error.issues
              : [{ code: 'ORDER_CONFLICT', message: error.message }],
          )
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
        card: cardSnapshot,
        delivery: state.draft.delivery,
      })

      if (result.isErr()) {
        toast.error(result.error.message)
        commit('setResult', null)
        commit('setPaymentIdempotencyKey', crypto.randomUUID())
        commit('setStep', 'summary')
        persistState(state)
        return
      }

      commit('setResult', result.value)

      if (result.value.status === 'APPROVED') {
        // Clear sensitive card data only after a successful charge.
        const sanitizedCard: CardDraft = {
          ...cardSnapshot,
          number: '',
          cvv: '',
        }
        commit('setCardDraft', sanitizedCard)
        applyDraftValidation(commit, validateCardDraft.execute(sanitizedCard), {
          draft: 'setCardDraft',
          errors: 'setCardErrors',
          valid: 'setCardValid',
          fallbackDraft: sanitizedCard,
        })
        commit('setPaymentIdempotencyKey', null)
        commit('setStep', 'result')
        dispatch('cart/close', undefined, { root: true })
      } else {
        // Decline/error: keep summary + card so the user can retry.
        commit('setPaymentIdempotencyKey', crypto.randomUUID())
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
  },
}
