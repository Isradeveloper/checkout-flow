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
    class="sticky top-0 z-30 border-b border-white/10 bg-foreground/95 backdrop-blur-md transition-[box-shadow] duration-300"
    :class="isOpen ? 'shadow-none' : 'shadow-nav'"
  >
    <div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
      <RouterLink to="/" class="flex items-center gap-2.5" aria-label="Forma home">
        <span
          class="grid size-8 place-items-center rounded-xl bg-primary text-sm font-bold tracking-tight text-primary-foreground"
        >
          f.
        </span>
        <span class="text-lg font-semibold tracking-tight text-background">
          forma<span class="text-primary">.</span>
        </span>
      </RouterLink>

      <nav class="flex items-center gap-3 text-sm text-background/80 sm:gap-6" aria-label="Main navigation">
        <RouterLink
          to="/#shop"
          class="hidden transition hover:text-background md:inline"
          @click="store.dispatch('cart/close')"
        >
          Shop
        </RouterLink>

        <button
          type="button"
          class="flex cursor-pointer items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-background transition duration-300 hover:bg-white/15"
          :class="isOpen ? 'bg-white/20 ring-2 ring-primary/40' : ''"
          :aria-expanded="isOpen"
          aria-controls="cart-back-layer"
          @click="onBagClick"
        >
          <span
            class="grid size-7 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground transition-transform duration-300"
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
