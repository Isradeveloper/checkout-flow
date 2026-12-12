<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue'
import { useStore } from 'vuex'
import { Toaster } from 'vue-sonner'
import CartBackLayer from '@/modules/cart/presentation/components/CartBackLayer.vue'
import Footer from '@/shared/presentation/components/Footer.vue'
import Navbar from '@/shared/presentation/components/Navbar.vue'
import 'vue-sonner/style.css'

const store = useStore()
const isCartOpen = computed(() => store.state.cart.isOpen as boolean)

function closeCart() {
  store.dispatch('cart/close')
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isCartOpen.value) closeCart()
}

watch(isCartOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
  if (open) window.scrollTo({ top: 0, behavior: 'smooth' })
})

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <div
    class="min-h-screen bg-indigo-700 text-slate-900"
    :class="isCartOpen ? 'h-dvh overflow-hidden' : ''"
  >
    <Navbar />

    <div class="relative">
      <div
        id="cart-back-layer"
        class="absolute inset-x-0 top-0 h-[min(68dvh,560px)] overflow-hidden"
        :aria-hidden="!isCartOpen"
      >
        <div
          class="backdrop-back-content h-full"
          :class="{ 'backdrop-back-content-open': isCartOpen }"
        >
          <CartBackLayer />
        </div>
      </div>

      <div
        class="backdrop-front relative z-10 flex min-h-[calc(100dvh-4rem)] flex-col bg-slate-50 will-change-transform"
        :class="
          isCartOpen
            ? 'backdrop-front-open cursor-pointer rounded-t-[1.5rem] shadow-[0_-16px_48px_rgba(15,23,42,0.32)]'
            : 'rounded-none shadow-none'
        "
        :aria-hidden="isCartOpen"
        @click="isCartOpen && closeCart()"
      >
        <div
          class="backdrop-peek flex shrink-0 items-center justify-center gap-2 border-b border-slate-200/80 px-5 py-3 text-xs font-medium text-slate-500"
          :class="{
            'backdrop-peek-open': isCartOpen,
            invisible: !isCartOpen,
            'h-0 overflow-hidden border-0 py-0': !isCartOpen,
          }"
        >
          <span class="h-1 w-10 rounded-full bg-slate-300" />
        </div>

        <div
          class="flex min-h-0 flex-1 flex-col"
          :class="{ 'pointer-events-none select-none': isCartOpen }"
        >
          <RouterView />
          <Footer />
        </div>
      </div>
    </div>

    <Toaster position="bottom-center" rich-colors close-button />
  </div>
</template>
