<script setup lang="ts">
import { Toaster } from 'vue-sonner'
import CartBackdrop from '@/modules/cart/presentation/components/CartBackdrop.vue'
import CheckoutOrderConflictModal from '@/modules/checkout/presentation/components/CheckoutOrderConflictModal.vue'
import CheckoutPaymentModal from '@/modules/checkout/presentation/components/CheckoutPaymentModal.vue'
import CheckoutResultModal from '@/modules/checkout/presentation/components/CheckoutResultModal.vue'
import Footer from '@/shared/presentation/components/Footer.vue'
import Navbar from '@/shared/presentation/components/Navbar.vue'
import 'vue-sonner/style.css'
</script>

<template>
  <CartBackdrop>
    <template #navbar>
      <Navbar />
    </template>

    <RouterView />
    <Footer />

    <template #overlays>
      <CheckoutPaymentModal />
      <CheckoutOrderConflictModal />
      <CheckoutResultModal />
      <Toaster position="bottom-center" rich-colors close-button />
    </template>
  </CartBackdrop>
</template>
