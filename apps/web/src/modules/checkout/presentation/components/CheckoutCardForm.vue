<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from 'vuex'
import {
  CARD_INSTALLMENT_OPTIONS,
} from '@checkout-flow/catalog'
import {
  CARD_CVV_MAX_LENGTH,
  CARD_NUMBER_DISPLAY_MAX_LENGTH,
  CARD_NUMBER_MAX_LENGTH,
  detectCardBrand,
  formatCardExpiryInput,
  formatCardNumberInput,
  onlyDigits,
} from '@checkout-flow/validation'
import type { CardDraft, CardField } from '../../domain/card'
import { getCardBrandIcon } from './card-brand-icons'
import CheckoutCardBrandIcon from './CheckoutCardBrandIcon.vue'
import CheckoutCardBrandList from './CheckoutCardBrandList.vue'
import FormField from '@/shared/presentation/components/FormField.vue'
import FormSection from '@/shared/presentation/components/FormSection.vue'
import FormSelect from '@/shared/presentation/components/FormSelect.vue'
import { useTouchedFields } from '@/shared/presentation/composables/use-touched-fields'

const store = useStore()

const card = computed(() => store.state.checkout.draft.card as CardDraft)
const cardLast4 = computed(() => store.state.checkout.cardLast4 as string | null)
const errors = computed(
  () => store.state.checkout.cardErrors as Partial<Record<CardField, string>>,
)
const isTokenizingCard = computed(() => store.state.checkout.isTokenizingCard as boolean)

const displayNumber = computed(() => formatCardNumberInput(card.value.number))
const matchedIcon = computed(() => getCardBrandIcon(detectCardBrand(card.value.number)))
const previousCardHint = computed(() =>
  !card.value.number && cardLast4.value ? `Previously ending in ${cardLast4.value}` : null,
)

/** After a reload the PAN/CVV are gone: tell the user to re-enter the card. */
const needsReentryNotice = computed(
  () => !card.value.number && !card.value.cvv && Boolean(cardLast4.value),
)

const installmentOptions = CARD_INSTALLMENT_OPTIONS.map((value) => ({
  value: String(value),
  label: String(value),
}))

const { markTouched, fieldError } = useTouchedFields<CardField>(errors)

function normalizeField(field: CardField, value: string): string | number {
  if (field === 'number') return onlyDigits(value).slice(0, CARD_NUMBER_MAX_LENGTH)
  if (field === 'cvv') return onlyDigits(value).slice(0, CARD_CVV_MAX_LENGTH)
  if (field === 'expiry') return formatCardExpiryInput(value)
  if (field === 'installments') return Number(value)
  return value
}

function updateField(field: CardField, value: string) {
  store.dispatch('checkout/updateCard', { [field]: normalizeField(field, value) })
}
</script>

<template>
  <FormSection title="Card" title-id="card-section-title">
    <div
      v-if="needsReentryNotice"
      class="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3"
      role="status"
    >
      <p class="text-sm text-amber-900 dark:text-amber-200">
        For your security, please re-enter your card.
        <span v-if="previousCardHint" class="font-medium">{{ previousCardHint }}.</span>
      </p>
    </div>

    <div class="space-y-1.5">
      <CheckoutCardBrandList :active-brand="matchedIcon?.brand ?? null" />

      <FormField
        id="card-number"
        label="Card number"
        required
        inputmode="numeric"
        autocomplete="cc-number"
        placeholder="4111 1111 1111 1111"
        :model-value="displayNumber"
        :maxlength="CARD_NUMBER_DISPLAY_MAX_LENGTH"
        :disabled="isTokenizingCard"
        :error="fieldError('number')"
        @update:model-value="updateField('number', $event)"
        @blur="markTouched('number')"
      >
        <template v-if="matchedIcon" #trailing>
          <CheckoutCardBrandIcon
            :provider="matchedIcon.slug"
            :title="matchedIcon.label"
            :size="20"
          />
        </template>
      </FormField>

      <p v-if="previousCardHint && !needsReentryNotice" class="text-muted-foreground text-xs">
        {{ previousCardHint }}
      </p>
    </div>

    <FormField
      id="card-holderName"
      label="Cardholder name"
      required
      autocomplete="cc-name"
      placeholder="John Doe"
      :model-value="card.holderName"
      :disabled="isTokenizingCard"
      :error="fieldError('holderName')"
      @update:model-value="updateField('holderName', $event)"
      @blur="markTouched('holderName')"
    />

    <div class="grid gap-3 sm:grid-cols-2">
      <FormField
        id="card-expiry"
        label="Expiry Date"
        required
        inputmode="numeric"
        autocomplete="cc-exp"
        placeholder="MM/YY"
        :model-value="card.expiry"
        :maxlength="5"
        :disabled="isTokenizingCard"
        :error="fieldError('expiry')"
        @update:model-value="updateField('expiry', $event)"
        @blur="markTouched('expiry')"
      />
      <FormField
        id="card-cvv"
        label="CVV"
        required
        inputmode="numeric"
        autocomplete="cc-csc"
        placeholder="123"
        :model-value="card.cvv"
        :maxlength="CARD_CVV_MAX_LENGTH"
        :disabled="isTokenizingCard"
        :error="fieldError('cvv')"
        @update:model-value="updateField('cvv', $event)"
        @blur="markTouched('cvv')"
      />
    </div>

    <FormSelect
      id="card-installments"
      label="Installments"
      required
      placeholder="Select installments"
      :model-value="String(card.installments)"
      :options="installmentOptions"
      :disabled="isTokenizingCard"
      :error="fieldError('installments')"
      @update:model-value="updateField('installments', $event)"
      @blur="markTouched('installments')"
    />
  </FormSection>
</template>
