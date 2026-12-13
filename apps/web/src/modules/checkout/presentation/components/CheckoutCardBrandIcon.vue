<script setup lang="ts">
import type { PaymentProvider } from '@tabler/payments-vue'
import { Payment } from '@tabler/payments-vue'
import { cn } from 'cn'

withDefaults(
  defineProps<{
    provider: PaymentProvider
    title?: string
    size?: number
    active?: boolean
    muted?: boolean
  }>(),
  {
    size: 22,
    active: false,
    muted: false,
  },
)
</script>

<template>
  <span
    :class="
      cn(
        'inline-flex rounded-md bg-white p-0.5 shadow-sm ring-1 ring-black/10 transition-opacity',
        active && 'ring-2 ring-ring',
        muted && 'opacity-35',
      )
    "
  >
    <Payment
      :provider="provider"
      :size="size"
      :title="title"
    />
  </span>
</template>
