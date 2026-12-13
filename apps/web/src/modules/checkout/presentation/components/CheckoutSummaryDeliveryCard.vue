<script setup lang="ts">
import { computed } from 'vue'
import type { DeliveryDraft } from '../../domain/delivery'
import CheckoutSummaryPanel from './CheckoutSummaryPanel.vue'

const props = defineProps<{
  delivery: DeliveryDraft
}>()

defineEmits<{
  change: []
}>()

const deliveryName = computed(() =>
  [props.delivery.firstName, props.delivery.lastName].filter(Boolean).join(' '),
)

const addressLines = computed(() => {
  const lines = [
    props.delivery.address,
    [props.delivery.city, props.delivery.state, props.delivery.zip].filter(Boolean).join(', '),
    props.delivery.country,
  ]
  return lines.filter((line) => Boolean(line?.trim()))
})
</script>

<template>
  <CheckoutSummaryPanel title="DELIVERY" @change="$emit('change')">
    <div class="space-y-1.5">
      <p class="text-lg font-semibold text-white">{{ deliveryName || '—' }}</p>
      <p v-if="delivery.email" class="text-sm leading-relaxed text-white/80">
        {{ delivery.email }}
      </p>
      <p v-if="delivery.phone" class="text-sm leading-relaxed text-white/80">
        {{ delivery.phone }}
      </p>
    </div>

    <div v-if="addressLines.length" class="mt-4 space-y-1 border-t border-white/15 pt-4">
      <p
        v-for="(line, index) in addressLines"
        :key="index"
        class="text-sm leading-relaxed text-white/80"
      >
        {{ line }}
      </p>
    </div>
  </CheckoutSummaryPanel>
</template>
