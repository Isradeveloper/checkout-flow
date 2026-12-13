import type { Result } from 'neverthrow'
import type { Commit, Module } from 'vuex'
import {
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
import {
  createEmptyDeliveryDraft,
  type DeliveryDraft,
  type DeliveryFieldErrors,
} from './domain/delivery'
import {
  clearCheckoutDraft,
  getCheckoutDraft,
  saveCheckoutDraft,
  validateCardDraft,
  validateDeliveryDraft,
} from './usecases'

export type { CheckoutDraft, CheckoutFormStep, CheckoutStep }

export type CheckoutState = {
  step: CheckoutStep
  formStep: CheckoutFormStep
  isModalOpen: boolean
  draft: CheckoutDraft
  /** Display-only hint from a previous session (never the full PAN). */
  cardLast4: string | null
  deliveryErrors: DeliveryFieldErrors
  cardErrors: CardFieldErrors
  isDeliveryValid: boolean
  isCardValid: boolean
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
    deliveryErrors: {},
    cardErrors: {},
    isDeliveryValid: false,
    isCardValid: false,
  }
}

function createInitialState(): CheckoutState {
  const snapshot = getCheckoutDraft.execute().unwrapOr(null)
  if (!snapshot) return emptyState()

  const delivery = snapshot.delivery
  const card = fromPersistedCardDraft(snapshot.card)

  const deliveryResult = validateDeliveryDraft.execute(delivery)
  const cardResult = validateCardDraft.execute(card)

  return {
    step: snapshot.step,
    formStep: snapshot.formStep,
    isModalOpen: snapshot.isModalOpen,
    draft: { delivery, card },
    cardLast4: snapshot.card.last4,
    deliveryErrors: deliveryResult.isErr() ? deliveryResult.error.fieldErrors : {},
    cardErrors: cardResult.isErr() ? cardResult.error.fieldErrors : {},
    isDeliveryValid: deliveryResult.isOk(),
    isCardValid: cardResult.isOk(),
  }
}

function persistState(state: CheckoutState) {
  saveCheckoutDraft.execute({
    delivery: state.draft.delivery,
    card: state.draft.card,
    cardLast4: state.cardLast4,
    step: state.step,
    formStep: state.formStep,
    isModalOpen: state.isModalOpen,
  })
}

export const checkoutModule: Module<CheckoutState, unknown> = {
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
  },

  actions: {
    openForm({ commit, state }) {
      commit('setStep', 'form')
      commit('setModalOpen', true)
      persistState(state)
    },
    closeModal({ commit, state }) {
      commit('setModalOpen', false)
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

      // Only replace the restored hint once the user finishes a valid PAN.
      const derivedLast4 = last4FromValidCardNumber(next.number)
      if ('number' in patch && derivedLast4) {
        commit('setCardLast4', derivedLast4)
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
