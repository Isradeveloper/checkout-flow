<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from 'vuex'
import type { Cart, CartItem } from '../../domain/cart'
import { formatCOP } from '@/shared/utils/currency'
import { onProductImageError } from '@/shared/utils/image'

const store = useStore()
const cart = computed(() => store.state.cart.cart as Cart)
const totalAmount = computed(() => store.getters['cart/totalAmount'] as number)
const canContinueCheckout = computed(() => store.getters['checkout/canContinue'] as boolean)

function maxQuantityFor(item: CartItem): number {
  const liveStock = store.getters['cart/stockFor'](item.productUid) as number | null
  if (liveStock !== null) return liveStock
  return Number.isFinite(item.maxQuantity) ? item.maxQuantity : 0
}

function setQuantity(item: CartItem, quantity: number) {
  store.dispatch('cart/updateQuantity', {
    productUid: item.productUid,
    quantity,
  })
}

function removeItem(item: CartItem) {
  store.dispatch('cart/removeProduct', item.productUid)
}

function clearBag() {
  store.dispatch('cart/clear')
}

function openCheckout() {
  store.dispatch('checkout/openForm')
}

function reviewSummary() {
  store.dispatch('checkout/continueToSummary')
}
</script>

<template>
  <section class="mx-auto flex h-full max-w-7xl flex-col px-5 pb-6 pt-4 text-white sm:px-8">
    <div class="mb-5 flex items-end justify-between gap-4">
      <div>
        <p class="text-xs font-semibold tracking-[0.2em] text-white/70">YOUR BAG</p>
        <h2 class="mt-1 text-3xl font-semibold tracking-[-0.03em] text-white">
          {{ cart.totalQuantity === 0 ? 'Empty for now' : `${cart.totalQuantity} in bag` }}
        </h2>
      </div>
      <button
        type="button"
        class="rounded-full border border-white/35 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-white/10"
        aria-label="Close bag"
        @click="store.dispatch('cart/close')"
      >
        Close
      </button>
    </div>

    <div
      v-if="cart.items.length === 0"
      class="rounded-2xl border border-white/20 bg-white/10 px-5 py-8"
    >
      <p class="text-base font-medium text-white">Your bag is empty for now.</p>
      <p class="mt-1 text-sm text-white/70">Explore the collection and add what feels right.</p>
    </div>

    <ul v-else class="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
      <li
        v-for="item in cart.items"
        :key="item.productUid"
        class="flex flex-col gap-3 rounded-2xl border border-white/15 bg-white/10 p-3 sm:flex-row sm:items-center sm:gap-4"
      >
        <div class="flex min-w-0 flex-1 items-center gap-4">
          <img
            :src="item.imageUrl"
            :alt="item.name"
            class="size-16 shrink-0 rounded-xl object-cover"
            @error="onProductImageError"
          />
          <div class="min-w-0 flex-1">
            <p class="truncate text-base font-semibold text-white">{{ item.name }}</p>
            <p class="mt-1 text-sm text-white/75">
              {{ item.sku }}
              <span class="mx-1.5 text-white/40">·</span>
              <span>{{ maxQuantityFor(item) }} in stock</span>
            </p>
            <p class="mt-1 text-base font-semibold tabular-nums text-white sm:hidden">
              {{ formatCOP(item.unitPrice * item.quantity) }}
            </p>
          </div>
          <p class="hidden shrink-0 text-base font-semibold tabular-nums text-white sm:block">
            {{ formatCOP(item.unitPrice * item.quantity) }}
          </p>
        </div>

        <div class="flex items-center justify-between gap-3 sm:justify-end">
          <div
            class="flex items-center rounded-xl border border-white/30 bg-white/5"
            role="group"
            :aria-label="`Quantity for ${item.name}`"
          >
            <button
              type="button"
              class="grid size-10 place-items-center text-lg font-medium text-white transition hover:bg-white/10 disabled:opacity-40"
              :disabled="item.quantity <= 1"
              :aria-label="`Decrease quantity of ${item.name}`"
              @click="setQuantity(item, item.quantity - 1)"
            >
              <span aria-hidden="true">−</span>
            </button>
            <output
              class="min-w-10 text-center text-base font-semibold tabular-nums text-white"
              aria-live="polite"
            >
              {{ item.quantity }}
            </output>
            <button
              type="button"
              class="grid size-10 place-items-center text-lg font-medium text-white transition hover:bg-white/10 disabled:opacity-40"
              :disabled="item.quantity >= maxQuantityFor(item)"
              :aria-label="`Increase quantity of ${item.name}`"
              @click="setQuantity(item, item.quantity + 1)"
            >
              <span aria-hidden="true">+</span>
            </button>
          </div>

          <button
            type="button"
            class="rounded-xl border border-white/30 px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
            :aria-label="`Remove ${item.name} from bag`"
            @click="removeItem(item)"
          >
            Remove
          </button>
        </div>
      </li>
    </ul>

    <div
      v-if="cart.items.length > 0"
      class="mt-5 flex flex-col items-end gap-4 border-t border-white/25 pt-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div class="text-right sm:text-left">
        <p class="text-xs font-semibold tracking-[0.18em] text-white/70">TOTAL</p>
        <p class="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-white">
          {{ formatCOP(totalAmount) }}
        </p>
      </div>
      <div class="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          class="rounded-xl border border-white/35 px-5 py-3 text-base font-semibold text-white transition hover:bg-white/10"
          aria-label="Clear bag"
          @click="clearBag"
        >
          Clear bag
        </button>
        <button
          v-if="canContinueCheckout"
          type="button"
          class="rounded-xl border border-white/35 px-5 py-3 text-base font-semibold text-white transition hover:bg-white/10"
          @click="openCheckout"
        >
          Edit payment
        </button>
        <button
          type="button"
          class="rounded-xl bg-primary px-5 py-3 text-base font-semibold text-primary-foreground transition hover:bg-primary/90"
          @click="canContinueCheckout ? reviewSummary() : openCheckout()"
        >
          {{ canContinueCheckout ? 'Review order' : 'Pay with credit card' }}
        </button>
      </div>
    </div>
  </section>
</template>
