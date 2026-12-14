<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from 'vuex'
import type { CheckoutFormStep } from '../../domain/checkout-draft'
import CheckoutCardForm from './CheckoutCardForm.vue'
import CheckoutDeliveryForm from './CheckoutDeliveryForm.vue'
import AppModal from '@/shared/presentation/components/AppModal.vue'
import {
  AppWizard,
  AppWizardFooter,
  type WizardStep,
} from '@/shared/presentation/components/wizard'

const FORM_STEPS: WizardStep[] = [
  { id: 'delivery', label: 'Delivery' },
  { id: 'card', label: 'Card' },
]

const store = useStore()

const isOpen = computed({
  get: () => store.state.checkout.isModalOpen as boolean,
  set: (value: boolean) => {
    if (!value) store.dispatch('checkout/closeModal')
  },
})

const formStep = computed(() => store.state.checkout.formStep as CheckoutFormStep)

const canAdvance = computed(() => store.getters['checkout/canAdvanceFormStep'] as boolean)
const canContinue = computed(() => store.getters['checkout/canContinue'] as boolean)
const isTokenizingCard = computed(() => store.state.checkout.isTokenizingCard as boolean)

const finishLabel = computed(() => (isTokenizingCard.value ? 'Validating card…' : 'Continue'))

const description = computed(() =>
  formStep.value === 'delivery'
    ? 'Step 1 of 2 — where should we deliver your order?'
    : 'Step 2 of 2 — enter your card details to continue.',
)

function close() {
  store.dispatch('checkout/closeModal')
}

function goNext() {
  store.dispatch('checkout/nextFormStep')
}

function goBack() {
  store.dispatch('checkout/previousFormStep')
}

function finish() {
  store.dispatch('checkout/continueToSummary')
}
</script>

<template>
  <AppModal
    v-model:open="isOpen"
    title="Pay with credit card"
    :description="description"
    class="sm:max-w-xl"
  >
    <AppWizard :step="formStep" :steps="FORM_STEPS" aria-label="Checkout steps">
      <template #delivery>
        <CheckoutDeliveryForm />
      </template>
      <template #card>
        <CheckoutCardForm />
      </template>
    </AppWizard>

    <template #footer>
      <AppWizardFooter
        :step="formStep"
        :steps="FORM_STEPS"
        :can-advance="canAdvance"
        :can-finish="canContinue && !isTokenizingCard"
        :finish-label="finishLabel"
        cancel-label="Close"
        @next="goNext"
        @back="goBack"
        @finish="finish"
        @cancel="close"
      />
    </template>
  </AppModal>
</template>
