<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue'
import { useStore } from 'vuex'
import { TransactionStatusCode } from '@checkout-flow/catalog'
import type { CheckoutResult } from '@/modules/checkout/domain/checkout-result'
import type { CheckoutStep } from '@/modules/checkout/domain/checkout-draft'
import CheckoutSummaryBackLayer from '@/modules/checkout/presentation/components/CheckoutSummaryBackLayer.vue'
import CartBackLayer from './CartBackLayer.vue'

const store = useStore()
const isCartOpen = computed(() => store.state.cart.isOpen as boolean)
const isCheckoutModalOpen = computed(() => store.state.checkout.isModalOpen as boolean)
const checkoutStep = computed(() => store.state.checkout.step as CheckoutStep)
const checkoutResult = computed(
  () => store.state.checkout.result as CheckoutResult | null,
)
/** Summary stays visible while paying and after a failed attempt; only success closes it. */
const showSummary = computed(() => {
  const step = checkoutStep.value
  if (step === 'summary' || step === 'processing') return true
  if (step === 'result' && checkoutResult.value?.status !== TransactionStatusCode.APPROVED)
    return true

  return false
})

function closeCart() {
  if (showSummary.value) {
    store.dispatch('checkout/leaveSummary')
  }
  store.dispatch('cart/close')
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isCartOpen.value && !isCheckoutModalOpen.value) {
    closeCart()
  }
}

/**
 * Lock via a class, not `body.style.overflow`.
 * reka-ui Dialog snapshots/restores inline overflow; writing it here left scroll
 * stuck after "Back to shop" (dialog restored the cart's previous `hidden`).
 */
function syncCartScrollLock(locked: boolean) {
  document.documentElement.classList.toggle('cart-scroll-lock', locked)
}

watch(
  isCartOpen,
  (open) => {
    syncCartScrollLock(open)
    if (open) window.scrollTo({ top: 0, behavior: 'smooth' })
  },
  { immediate: true },
)

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  if (checkoutStep.value === 'summary' && !isCartOpen.value) {
    store.dispatch('cart/open')
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  syncCartScrollLock(false)
})
</script>

<template>
  <div
    class="min-h-screen bg-foreground text-foreground"
    :class="isCartOpen ? 'h-dvh overflow-hidden' : ''"
  >
    <slot name="navbar" />

    <div class="relative">
      <div
        id="cart-back-layer"
        class="absolute inset-x-0 top-0 overflow-hidden"
        :class="showSummary ? 'h-[min(90dvh,920px)]' : 'h-[min(78dvh,720px)]'"
        :aria-hidden="!isCartOpen"
      >
        <div
          class="backdrop-back-content h-full"
          :class="{ 'backdrop-back-content-open': isCartOpen }"
        >
          <CheckoutSummaryBackLayer v-if="showSummary" />
          <CartBackLayer v-else />
        </div>
      </div>

      <div
        class="backdrop-front relative z-10 flex min-h-[calc(100dvh-4rem)] flex-col bg-background will-change-transform"
        :class="[
          isCartOpen
            ? 'backdrop-front-open cursor-pointer rounded-t-[1.5rem] shadow-backdrop-front'
            : 'rounded-none shadow-none',
          isCartOpen && showSummary ? 'backdrop-front-open-summary' : '',
        ]"
        :aria-hidden="isCartOpen"
        @click="isCartOpen && closeCart()"
      >
        <div
          class="backdrop-peek flex shrink-0 items-center justify-center gap-2 border-b border-border/80 px-5 py-3 text-xs font-medium text-muted-foreground"
          :class="{
            'backdrop-peek-open': isCartOpen,
            invisible: !isCartOpen,
            'h-0 overflow-hidden border-0 py-0': !isCartOpen,
          }"
        >
          <span class="h-1 w-10 rounded-full bg-border" />
        </div>

        <div
          class="flex min-h-0 flex-1 flex-col"
          :class="{ 'pointer-events-none select-none': isCartOpen }"
        >
          <slot />
        </div>
      </div>
    </div>

    <slot name="overlays" />
  </div>
</template>
