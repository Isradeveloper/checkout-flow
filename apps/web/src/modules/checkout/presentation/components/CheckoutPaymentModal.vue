<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from 'vuex'
import CheckoutDeliveryForm from './CheckoutDeliveryForm.vue'
import AppModal from '@/shared/presentation/components/AppModal.vue'
import { Button } from '@/shared/presentation/components/ui/button'

const store = useStore()

const isOpen = computed({
  get: () => store.state.checkout.isModalOpen as boolean,
  set: (value: boolean) => {
    if (!value) store.dispatch('checkout/closeModal')
  },
})

const canContinue = computed(() => store.getters['checkout/isDeliveryValid'] as boolean)

function close() {
  store.dispatch('checkout/closeModal')
}
</script>

<template>
  <AppModal
    v-model:open="isOpen"
    title="Pay with credit card"
    description="Complete delivery details to continue to payment."
    class="sm:max-w-xl"
  >
    <CheckoutDeliveryForm />

    <template #footer>
      <Button type="button" variant="outline" @click="close">Close</Button>
      <Button type="button" :disabled="!canContinue">Continue</Button>
    </template>
  </AppModal>
</template>
