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
    // While tokenizing, the modal must not be dismissed (X / Escape / overlay).
    if (!value && !isTokenizingCard.value) store.dispatch('checkout/closeModal')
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
    :prevent-close="isTokenizingCard"
    class="sm:max-w-xl"
  >
    <div
      v-if="isTokenizingCard"
      class="mb-4 flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3"
      role="status"
      aria-live="polite"
    >
      <span
        class="size-5 shrink-0 animate-spin rounded-full border-2 border-amber-500/30 border-t-amber-600 dark:border-t-amber-400"
        aria-hidden="true"
      />
      <p class="text-sm text-amber-900 dark:text-amber-200">
        Validating your card, please don't close this window…
      </p>
    </div>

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
        :cancel-disabled="isTokenizingCard"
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
