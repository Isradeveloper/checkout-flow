<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from 'vuex'
import type { CheckoutResult } from '../../domain/checkout-result'
import type { CheckoutStep } from '../../domain/checkout-draft'
import AppModal from '@/shared/presentation/components/AppModal.vue'

const store = useStore()

const step = computed(() => store.state.checkout.step as CheckoutStep)
const result = computed(() => store.state.checkout.result as CheckoutResult | null)

const isOpen = computed({
  get: () => step.value === 'processing' || step.value === 'result',
  set: (value: boolean) => {
    if (!value && step.value === 'result') {
      if (isApproved.value) {
        store.dispatch('checkout/dismissResult')
      } else {
        store.dispatch('checkout/retryAfterDecline')
      }
    }
  },
})

const isProcessing = computed(() => step.value === 'processing')
const isApproved = computed(() => result.value?.status === 'APPROVED')
const isFailed = computed(
  () => result.value?.status === 'DECLINED' || result.value?.status === 'ERROR',
)

const title = computed(() => {
  if (isProcessing.value) return 'Processing payment'
  if (isApproved.value) return 'Payment successful'
  if (result.value?.status === 'ERROR') return 'Payment error'
  return 'Payment declined'
})

const description = computed(() => {
  if (isProcessing.value) return 'Please wait while we confirm your payment.'
  return result.value?.message ?? ''
})

function tryAgain() {
  store.dispatch('checkout/retryAfterDecline')
}

function backToShop() {
  store.dispatch('checkout/backToShop')
}
</script>

<template>
  <AppModal
    v-model:open="isOpen"
    :title="title"
    :description="description"
    :show-close-button="!isProcessing"
    class="sm:max-w-md"
  >
    <div v-if="isProcessing" class="flex flex-col items-center gap-4 py-6 text-center">
      <span
        class="size-10 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-foreground"
        aria-hidden="true"
      />
      <p class="text-sm text-muted-foreground">Confirming your card…</p>
    </div>

    <div v-else-if="result" class="space-y-4 py-2">
      <div
        class="rounded-xl border px-4 py-3"
        :class="
          isApproved
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
            : 'border-red-500/30 bg-red-500/10 text-red-800 dark:text-red-200'
        "
      >
        <p class="text-sm font-medium">
          {{ isApproved ? 'Approved' : result.status === 'ERROR' ? 'Error' : 'Declined' }}
        </p>
        <p class="mt-1 text-xs opacity-80">Transaction {{ result.transactionNumber }}</p>
        <p v-if="result.orderNumber" class="mt-1 text-xs opacity-80">
          Order {{ result.orderNumber }}
        </p>
      </div>

      <p v-if="isApproved" class="text-sm text-muted-foreground">
        Your order is confirmed. You can return to the shop whenever you are ready.
      </p>
      <p v-else class="text-sm text-muted-foreground">
        No charge was completed. You can try another card or return to the shop.
      </p>
    </div>

    <template v-if="!isProcessing" #footer>
      <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          v-if="isFailed"
          type="button"
          class="rounded-xl border border-border bg-background px-5 py-2.5 text-sm font-semibold transition hover:bg-muted"
          @click="tryAgain"
        >
          Try again
        </button>
        <button
          type="button"
          class="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
          @click="backToShop"
        >
          Back to shop
        </button>
      </div>
    </template>
  </AppModal>
</template>
