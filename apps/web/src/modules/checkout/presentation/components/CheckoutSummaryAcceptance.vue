<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useStore } from 'vuex'
import type { AcceptanceState, AcceptanceTermKey, AcceptanceTerms } from '../../domain/acceptance'
import { Checkbox } from '@/shared/presentation/components/ui/checkbox'
import { Label } from '@/shared/presentation/components/ui/label'

type AcceptanceRow = {
  term: AcceptanceTermKey
  inputId: string
  linkText: string
}

const ROWS: readonly AcceptanceRow[] = [
  {
    term: 'endUserPolicy',
    inputId: 'accept-end-user-policy',
    linkText: 'end-user policy',
  },
  {
    term: 'personalDataAuth',
    inputId: 'accept-personal-data-auth',
    linkText: 'personal data authorization',
  },
]

const store = useStore()

const terms = computed(() => store.state.checkout.acceptanceTerms as AcceptanceTerms | null)
const acceptance = computed(() => store.state.checkout.acceptance as AcceptanceState)
const isLoading = computed(() => store.state.checkout.isLoadingAcceptance as boolean)
const loadError = computed(() => store.state.checkout.acceptanceError as string | null)

onMounted(() => {
  store.dispatch('checkout/loadAcceptanceTerms')
})

function setAccepted(term: AcceptanceTermKey, value: boolean | 'indeterminate') {
  store.dispatch('checkout/setTermAccepted', { term, accepted: value === true })
}

function retryLoad() {
  store.dispatch('checkout/loadAcceptanceTerms')
}
</script>

<template>
  <section aria-label="Payment terms">
    <p v-if="isLoading && !terms" class="text-xs text-white/70">Loading payment terms…</p>

    <div v-else-if="!terms" class="flex flex-wrap items-center gap-2 text-xs text-white/80">
      <span>{{ loadError ?? 'Payment terms are unavailable.' }}</span>
      <button
        type="button"
        class="font-semibold text-white underline-offset-4 transition hover:underline disabled:opacity-50"
        :disabled="isLoading"
        @click="retryLoad"
      >
        Try again
      </button>
    </div>

    <div
      v-else
      class="flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:gap-x-5"
    >
      <span class="text-xs font-medium text-white/70">Accept:</span>
      <div v-for="row in ROWS" :key="row.term" class="flex items-center gap-2">
        <Checkbox
          :id="row.inputId"
          class="border-white/60 bg-white/10"
          :model-value="acceptance[row.term]"
          @update:model-value="setAccepted(row.term, $event)"
        />
        <Label :for="row.inputId" class="text-xs leading-4 font-normal whitespace-nowrap">
          <a
            :href="terms[row.term].permalink"
            target="_blank"
            rel="noopener noreferrer"
            class="font-semibold text-white underline underline-offset-4"
            >{{ row.linkText }}</a
          >
        </Label>
      </div>
    </div>
  </section>
</template>
