<script setup lang="ts">
import { Toaster } from 'vue-sonner'
import CartBackdrop from '@/modules/cart/presentation/components/CartBackdrop.vue'
import CheckoutPaymentModal from '@/modules/checkout/presentation/components/CheckoutPaymentModal.vue'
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
      <Toaster position="bottom-center" rich-colors close-button />
    </template>
  </CartBackdrop>
</template>
