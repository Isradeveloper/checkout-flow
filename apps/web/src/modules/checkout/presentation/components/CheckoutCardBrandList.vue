<script setup lang="ts">
import type { CardBrand } from '@checkout-flow/validation'
import { CARD_BRAND_ICONS } from './card-brand-icons'
import CheckoutCardBrandIcon from './CheckoutCardBrandIcon.vue'

defineProps<{
  activeBrand?: CardBrand | null
}>()
</script>

<template>
  <ul
    class="flex flex-wrap items-center gap-1.5"
    aria-label="Card brand logos"
  >
    <li
      v-for="item in CARD_BRAND_ICONS"
      :key="item.brand"
    >
      <CheckoutCardBrandIcon
        :provider="item.slug"
        :title="item.label"
        :active="activeBrand === item.brand"
        :muted="Boolean(activeBrand) && activeBrand !== item.brand"
      />
    </li>
  </ul>
</template>
