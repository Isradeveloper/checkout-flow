<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from 'vuex'

const store = useStore()
const totalQuantity = computed(() => store.getters['cart/totalQuantity'] as number)
const isOpen = computed(() => store.state.cart.isOpen as boolean)

function onBagClick() {
  store.dispatch('cart/toggle')
}
</script>

<template>
  <header
    class="sticky top-0 z-30 border-b border-white/10 bg-indigo-700/95 backdrop-blur-md transition-[box-shadow] duration-300"
    :class="isOpen ? 'shadow-none' : 'shadow-[0_8px_24px_rgba(49,46,129,0.18)]'"
  >
    <div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
      <RouterLink to="/" class="flex items-center gap-2.5" aria-label="Forma home">
        <span
          class="grid size-8 place-items-center rounded-xl bg-white text-sm font-bold tracking-tight text-indigo-700"
        >
          f.
        </span>
        <span class="text-lg font-semibold tracking-tight text-white">
          forma<span class="text-indigo-200">.</span>
        </span>
      </RouterLink>

      <nav class="flex items-center gap-3 text-sm text-indigo-100 sm:gap-6" aria-label="Main navigation">
        <RouterLink
          to="/#shop"
          class="hidden transition hover:text-white md:inline"
          @click="store.dispatch('cart/close')"
        >
          Shop
        </RouterLink>

        <button
          type="button"
          class="flex cursor-pointer items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-white transition duration-300 hover:bg-white/15"
          :class="isOpen ? 'bg-white/20 ring-2 ring-white/30' : ''"
          :aria-expanded="isOpen"
          aria-controls="cart-back-layer"
          @click="onBagClick"
        >
          <span
            class="grid size-7 place-items-center rounded-full bg-white text-xs font-semibold text-indigo-700 transition-transform duration-300"
            :class="isOpen ? 'scale-110' : 'scale-100'"
          >
            {{ totalQuantity }}
          </span>
          <span class="text-xs font-semibold tracking-wide">Bag</span>
        </button>
      </nav>
    </div>
  </header>
</template>
