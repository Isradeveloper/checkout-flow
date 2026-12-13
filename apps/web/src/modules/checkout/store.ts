import type { Module } from 'vuex'

export type CheckoutStep = 'idle' | 'form' | 'summary' | 'processing' | 'result'

export type CheckoutState = {
  step: CheckoutStep
  isModalOpen: boolean
}

export const checkoutModule: Module<CheckoutState, unknown> = {
  namespaced: true,

  state: (): CheckoutState => ({
    step: 'idle',
    isModalOpen: false,
  }),

  mutations: {
    setStep(state, step: CheckoutStep) {
      state.step = step
    },
    setModalOpen(state, isModalOpen: boolean) {
      state.isModalOpen = isModalOpen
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
  },
}
