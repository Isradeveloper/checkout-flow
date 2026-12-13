<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from 'vuex'
import AppModal from '@/shared/presentation/components/AppModal.vue'
import { Button } from '@/shared/presentation/components/ui/button'

const store = useStore()

const isOpen = computed({
  get: () => store.state.checkout.isModalOpen as boolean,
  set: (value: boolean) => {
    if (!value) store.dispatch('checkout/closeModal')
  },
})

function close() {
  store.dispatch('checkout/closeModal')
}
</script>

<template>
  <AppModal
    v-model:open="isOpen"
    title="Pay with credit card"
    description="Card and delivery details will go here."
  >
    <template #footer>
      <Button type="button" variant="outline" @click="close">Close</Button>
      <Button type="button" disabled>Continue</Button>
    </template>
  </AppModal>
</template>
