<script setup lang="ts">
import type { CartItem } from '@/modules/cart/domain/cart'
import { formatCOP } from '@/shared/utils/currency'
import { onProductImageError } from '@/shared/utils/image'

defineProps<{
  items: CartItem[]
}>()

defineEmits<{
  change: []
}>()
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-4">
      <p class="text-xs font-semibold tracking-[0.18em] text-white/70">YOUR BAG</p>
      <button
        type="button"
        class="shrink-0 text-sm font-semibold text-white underline-offset-4 transition hover:underline"
        @click="$emit('change')"
      >
        Change
      </button>
    </div>

    <ul class="space-y-4">
      <li
        v-for="item in items"
        :key="item.productUid"
        class="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 sm:gap-5 sm:p-5"
      >
        <img
          :src="item.imageUrl"
          :alt="item.name"
          class="size-16 shrink-0 rounded-xl object-cover sm:size-20"
          @error="onProductImageError"
        />
        <div class="min-w-0 flex-1 space-y-1">
          <p class="truncate text-base font-semibold text-white sm:text-lg">{{ item.name }}</p>
          <p class="text-sm text-white/70">{{ item.sku }}</p>
        </div>
        <p
          class="shrink-0 text-base font-semibold tabular-nums text-white sm:text-lg"
          :aria-label="`Quantity ${item.quantity}`"
        >
          ×{{ item.quantity }}
        </p>
        <p class="w-28 shrink-0 text-right text-base font-semibold tabular-nums text-white sm:w-32 sm:text-lg">
          {{ formatCOP(item.unitPrice * item.quantity) }}
        </p>
      </li>
    </ul>
  </div>
</template>
