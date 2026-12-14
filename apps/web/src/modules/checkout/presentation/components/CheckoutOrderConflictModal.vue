<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from 'vuex'
import type { CheckoutOrderConflictIssue } from '../../domain/errors/checkout.errors'
import AppModal from '@/shared/presentation/components/AppModal.vue'

const store = useStore()

const issues = computed(
  () => store.state.checkout.orderConflictIssues as CheckoutOrderConflictIssue[] | null,
)

const isOpen = computed({
  get: () => (issues.value?.length ?? 0) > 0,
  set: (value: boolean) => {
    if (!value) store.dispatch('checkout/dismissOrderConflict')
  },
})

function labelForIssue(issue: CheckoutOrderConflictIssue): string {
  switch (issue.code) {
    case 'PRODUCT_NOT_FOUND':
      return 'Unavailable'
    case 'PRICE_MISMATCH':
      return 'Price changed'
    case 'INSUFFICIENT_STOCK':
      return 'Low stock'
    default:
      return 'Update needed'
  }
}

function titleForIssue(issue: CheckoutOrderConflictIssue): string {
  const name = issue.productName?.trim()
  if (name) return name
  return issue.message
}

function reviewBag() {
  store.dispatch('checkout/reviewBagAfterConflict')
}
</script>

<template>
  <AppModal
    v-model:open="isOpen"
    title="Your bag needs an update"
    description="We couldn’t place the order with the current items. Review the details below, then update your bag before trying again."
    class="sm:max-w-md"
  >
    <ul class="space-y-3" role="list">
      <li
        v-for="(issue, index) in issues"
        :key="`${issue.code}-${issue.productUid ?? index}`"
        class="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="text-sm font-semibold text-foreground">
              {{ titleForIssue(issue) }}
            </p>
            <p class="mt-1 text-sm text-muted-foreground">
              {{ issue.message }}
            </p>
          </div>
          <span
            class="shrink-0 rounded-md bg-amber-500/15 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-900 dark:text-amber-100"
          >
            {{ labelForIssue(issue) }}
          </span>
        </div>
      </li>
    </ul>

    <template #footer>
      <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          class="rounded-xl border border-border bg-background px-5 py-2.5 text-sm font-semibold transition hover:bg-muted"
          @click="isOpen = false"
        >
          Stay on summary
        </button>
        <button
          type="button"
          class="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
          @click="reviewBag"
        >
          Review bag
        </button>
      </div>
    </template>
  </AppModal>
</template>
