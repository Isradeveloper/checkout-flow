import type { Result } from 'neverthrow'
import type { Commit, Module } from 'vuex'
import {
  createEmptyCardDraft,
  type CardDraft,
  type CardFieldErrors,
} from './domain/card'
import {
  createEmptyDeliveryDraft,
  type DeliveryDraft,
  type DeliveryFieldErrors,
} from './domain/delivery'
import { validateCardDraft, validateDeliveryDraft } from './usecases'

export type CheckoutStep = 'idle' | 'form' | 'summary' | 'processing' | 'result'

export type CheckoutFormStep = 'delivery' | 'card'

export type CheckoutDraft = {
  delivery: DeliveryDraft
  card: CardDraft
}

export type CheckoutState = {
  step: CheckoutStep
  formStep: CheckoutFormStep
  isModalOpen: boolean
  draft: CheckoutDraft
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

export const checkoutModule: Module<CheckoutState, unknown> = {
  namespaced: true,

  state: (): CheckoutState => ({
    step: 'idle',
    formStep: 'delivery',
    isModalOpen: false,
    draft: {
      delivery: createEmptyDeliveryDraft(),
      card: createEmptyCardDraft(),
    },
    deliveryErrors: {},
    cardErrors: {},
    isDeliveryValid: false,
    isCardValid: false,
  }),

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
    openForm({ commit }) {
      commit('setStep', 'form')
      commit('setFormStep', 'delivery')
      commit('setModalOpen', true)
    },
    closeModal({ commit, state }) {
      commit('setModalOpen', false)
      if (state.step === 'form') {
        commit('setStep', 'idle')
      }
    },
    nextFormStep({ commit, state, getters }) {
      if (state.formStep !== 'delivery' || !getters.canAdvanceFormStep) return
      commit('setFormStep', 'card')
    },
    previousFormStep({ commit, state }) {
      if (state.formStep !== 'card') return
      commit('setFormStep', 'delivery')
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
    },
    updateCard({ commit, state }, patch: Partial<CardDraft>) {
      const next: CardDraft = {
        ...state.draft.card,
        ...patch,
      }

      applyDraftValidation(commit, validateCardDraft.execute(next), {
        draft: 'setCardDraft',
        errors: 'setCardErrors',
        valid: 'setCardValid',
        fallbackDraft: next,
      })
    },
  },
}
