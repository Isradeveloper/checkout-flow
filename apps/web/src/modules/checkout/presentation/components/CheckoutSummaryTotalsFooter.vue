<script setup lang="ts">
import type { CheckoutTotals } from '@checkout-flow/catalog'
import { formatCOP } from '@/shared/utils/currency'
import CheckoutSummaryAcceptance from './CheckoutSummaryAcceptance.vue'

defineProps<{
  totals: CheckoutTotals
  canPay: boolean
  payDisabled: boolean
  isSubmitting?: boolean
}>()

defineEmits<{
  pay: []
}>()
</script>

<template>
  <div class="mt-8 space-y-5 border-t border-white/25 pt-6">
    <dl class="max-w-md space-y-3 text-sm sm:ml-auto">
      <div class="flex items-center justify-between gap-8">
        <dt class="text-white/70">Subtotal</dt>
        <dd class="tabular-nums font-medium text-white">{{ formatCOP(totals.subtotal) }}</dd>
      </div>
      <div class="flex items-center justify-between gap-8">
        <dt class="text-white/70">Base fee</dt>
        <dd class="tabular-nums font-medium text-white">{{ formatCOP(totals.baseFee) }}</dd>
      </div>
      <div class="flex items-center justify-between gap-8">
        <dt class="text-white/70">Delivery fee</dt>
        <dd class="tabular-nums font-medium text-white">{{ formatCOP(totals.deliveryFee) }}</dd>
      </div>
    </dl>

    <p v-if="!canPay" class="text-sm text-white/70 sm:text-right">
      Complete delivery, confirm your card and accept the terms to pay.
    </p>

    <CheckoutSummaryAcceptance />

    <div
      class="flex flex-col gap-5 border-t border-white/15 pt-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <p class="text-xs font-semibold tracking-[0.18em] text-white/70">TOTAL</p>
        <p class="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-white">
          {{ formatCOP(totals.total) }}
        </p>
      </div>
      <button
        type="button"
        class="inline-flex min-w-40 items-center justify-center gap-2 rounded-xl bg-primary px-8 py-3.5 text-base font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="payDisabled || isSubmitting"
        @click="$emit('pay')"
      >
        <span
          v-if="isSubmitting"
          class="size-4 animate-spin rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground"
          aria-hidden="true"
        />
        {{ isSubmitting ? 'Preparing…' : 'Pay' }}
      </button>
    </div>
  </div>
</template>
