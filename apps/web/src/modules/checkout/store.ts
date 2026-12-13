import type { Module } from 'vuex'
import {
  createEmptyDeliveryDraft,
  type DeliveryDraft,
  type DeliveryFieldErrors,
} from './domain/delivery'
import { validateDeliveryDraft } from './usecases'

export type CheckoutStep = 'idle' | 'form' | 'summary' | 'processing' | 'result'

export type CheckoutDraft = {
  delivery: DeliveryDraft
}

export type CheckoutState = {
  step: CheckoutStep
  isModalOpen: boolean
  draft: CheckoutDraft
  deliveryErrors: DeliveryFieldErrors
  isDeliveryValid: boolean
}

export const checkoutModule: Module<CheckoutState, unknown> = {
  namespaced: true,

  state: (): CheckoutState => ({
    step: 'idle',
    isModalOpen: false,
    draft: {
      delivery: createEmptyDeliveryDraft(),
    },
    deliveryErrors: {},
    isDeliveryValid: false,
  }),

  getters: {
    isDeliveryValid: (state) => state.isDeliveryValid,
  },

  mutations: {
    setStep(state, step: CheckoutStep) {
      state.step = step
    },
    setModalOpen(state, isModalOpen: boolean) {
      state.isModalOpen = isModalOpen
    },
    setDeliveryDraft(state, delivery: DeliveryDraft) {
      state.draft.delivery = delivery
    },
    setDeliveryErrors(state, deliveryErrors: DeliveryFieldErrors) {
      state.deliveryErrors = deliveryErrors
    },
    setDeliveryValid(state, isDeliveryValid: boolean) {
      state.isDeliveryValid = isDeliveryValid
    },
  },

  actions: {
    openForm({ commit }) {
      commit('setStep', 'form')
      commit('setModalOpen', true)
    },
    closeModal({ commit, state }) {
      commit('setModalOpen', false)
      if (state.step === 'form') {
        commit('setStep', 'idle')
      }
    },
    updateDelivery({ commit, state }, patch: Partial<DeliveryDraft>) {
      const next: DeliveryDraft = {
        ...state.draft.delivery,
        ...patch,
      }

      validateDeliveryDraft.execute(next).match(
        (delivery) => {
          commit('setDeliveryDraft', delivery)
          commit('setDeliveryErrors', {})
          commit('setDeliveryValid', true)
        },
        (error) => {
          commit('setDeliveryDraft', next)
          commit('setDeliveryErrors', error.fieldErrors)
          commit('setDeliveryValid', false)
        },
      )
    },
  },
}
