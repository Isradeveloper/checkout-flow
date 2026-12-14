<script setup lang="ts">
import { detectCardBrand, type CardBrand } from '@checkout-flow/validation'
import { Payment } from '@tabler/payments-vue'
import { computed } from 'vue'
import type { CardDraft } from '../../domain/card'
import { getCardBrandIcon } from './card-brand-icons'
import CheckoutSummaryPanel from './CheckoutSummaryPanel.vue'

const props = defineProps<{
  card: CardDraft
  cardLast4: string | null
  cardBrand: CardBrand | null
}>()

defineEmits<{
  change: []
}>()

const brandIcon = computed(() =>
  getCardBrandIcon(detectCardBrand(props.card.number) ?? props.cardBrand),
)

const primaryLabel = computed(() => {
  if (brandIcon.value && props.cardLast4) {
    return `${brandIcon.value.label} · Ending in ${props.cardLast4}`
  }
  if (brandIcon.value) return brandIcon.value.label
  if (props.cardLast4) return `Card ending in ${props.cardLast4}`
  return 'Card on file'
})
</script>

<template>
  <CheckoutSummaryPanel title="PAYMENT" @change="$emit('change')">
    <div class="flex items-start gap-4">
      <span
        v-if="brandIcon"
        class="inline-flex shrink-0 items-center justify-center rounded-xl bg-white p-3 shadow-sm ring-1 ring-black/10"
        :title="brandIcon.label"
      >
        <Payment :provider="brandIcon.slug" :size="34" :title="brandIcon.label" />
      </span>

      <div class="min-w-0 flex-1 space-y-3 pt-1">
        <p class="text-lg font-semibold leading-snug text-white">{{ primaryLabel }}</p>
        <p
          v-if="card.holderName || card.expiry || card.installments"
          class="text-sm leading-relaxed text-white/80"
        >
          <span v-if="card.holderName">{{ card.holderName }}</span>
          <span v-if="card.holderName && card.expiry" class="mx-2 text-white/40">·</span>
          <span v-if="card.expiry">Exp {{ card.expiry }}</span>
          <span
            v-if="(card.holderName || card.expiry) && card.installments"
            class="mx-2 text-white/40"
          >·</span>
          <span v-if="card.installments">{{ card.installments }}</span>
        </p>
      </div>
    </div>
  </CheckoutSummaryPanel>
</template>
