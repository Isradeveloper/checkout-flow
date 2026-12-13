<script setup lang="ts">
import { computed, ref } from 'vue'
import { useStore } from 'vuex'
import { PHONE_E164_SPACED_EXAMPLE } from '@checkout-flow/validation'
import type { DeliveryDraft, DeliveryField } from '../../domain/delivery'
import FormField from '@/shared/presentation/components/FormField.vue'
import { onlyDigits } from '@/shared/utils/digits'

const store = useStore()

const delivery = computed(() => store.state.checkout.draft.delivery as DeliveryDraft)
const errors = computed(
  () => store.state.checkout.deliveryErrors as Partial<Record<DeliveryField, string>>,
)

const touched = ref<Partial<Record<DeliveryField, boolean>>>({})

function updateField(field: DeliveryField, value: string) {
  const nextValue = field === 'zip' ? onlyDigits(value) : value
  store.dispatch('checkout/updateDelivery', { [field]: nextValue })
}

function markTouched(field: DeliveryField) {
  touched.value = { ...touched.value, [field]: true }
}

function fieldError(field: DeliveryField): string | undefined {
  if (!touched.value[field]) return undefined
  return errors.value[field]
}
</script>

<template>
  <section class="space-y-4" aria-labelledby="delivery-section-title">
    <div class="flex items-baseline justify-between gap-3">
      <p
        id="delivery-section-title"
        class="text-[0.7rem] font-semibold tracking-[0.18em] text-muted-foreground uppercase"
      >
        Delivery
      </p>
      <p class="text-xs text-muted-foreground">
        Required fields marked <span class="text-foreground">*</span>
      </p>
    </div>

    <div class="space-y-3">
      <div class="grid gap-3 sm:grid-cols-2">
        <FormField
          id="delivery-firstName"
          label="First name"
          required
          :model-value="delivery.firstName"
          autocomplete="given-name"
          placeholder="John"
          :error="fieldError('firstName')"
          @update:model-value="updateField('firstName', $event)"
          @blur="markTouched('firstName')"
        />
        <FormField
          id="delivery-lastName"
          label="Last name"
          required
          :model-value="delivery.lastName"
          autocomplete="family-name"
          placeholder="Doe"
          :error="fieldError('lastName')"
          @update:model-value="updateField('lastName', $event)"
          @blur="markTouched('lastName')"
        />
      </div>

      <div class="grid gap-3 sm:grid-cols-2">
        <FormField
          id="delivery-email"
          label="Email"
          required
          type="email"
          :model-value="delivery.email"
          autocomplete="email"
          placeholder="john.doe@example.com"
          :error="fieldError('email')"
          @update:model-value="updateField('email', $event)"
          @blur="markTouched('email')"
        />
        <FormField
          id="delivery-phone"
          label="Phone"
          required
          type="tel"
          :model-value="delivery.phone"
          autocomplete="tel"
          :placeholder="PHONE_E164_SPACED_EXAMPLE"
          :error="fieldError('phone')"
          @update:model-value="updateField('phone', $event)"
          @blur="markTouched('phone')"
        />
      </div>

      <FormField
        id="delivery-address"
        label="Address"
        required
        :model-value="delivery.address"
        autocomplete="street-address"
        placeholder="Calle 1 #2-3"
        :error="fieldError('address')"
        @update:model-value="updateField('address', $event)"
        @blur="markTouched('address')"
      />

      <div class="grid gap-3 sm:grid-cols-2">
        <FormField
          id="delivery-city"
          label="City"
          required
          :model-value="delivery.city"
          autocomplete="address-level2"
          placeholder="Bogotá"
          :error="fieldError('city')"
          @update:model-value="updateField('city', $event)"
          @blur="markTouched('city')"
        />
        <FormField
          id="delivery-state"
          label="State"
          optional
          :model-value="delivery.state ?? ''"
          autocomplete="address-level1"
          placeholder="Cundinamarca"
          @update:model-value="updateField('state', $event)"
        />
      </div>

      <div class="grid gap-3 sm:grid-cols-2">
        <FormField
          id="delivery-country"
          label="Country"
          optional
          :model-value="delivery.country ?? ''"
          autocomplete="country-name"
          placeholder="Colombia"
          @update:model-value="updateField('country', $event)"
        />
        <FormField
          id="delivery-zip"
          label="ZIP"
          optional
          inputmode="numeric"
          :model-value="delivery.zip ?? ''"
          autocomplete="postal-code"
          placeholder="110111"
          :error="fieldError('zip')"
          @update:model-value="updateField('zip', $event)"
          @blur="markTouched('zip')"
        />
      </div>
    </div>
  </section>
</template>
