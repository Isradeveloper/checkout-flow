<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from 'vuex'
import {
  COUNTRIES,
  IDENTIFICATION_TYPES,
} from '@checkout-flow/catalog'
import { onlyDigits, PHONE_E164_SPACED_EXAMPLE } from '@checkout-flow/validation'
import type { DeliveryDraft, DeliveryField } from '../../domain/delivery'
import FormField from '@/shared/presentation/components/FormField.vue'
import FormSection from '@/shared/presentation/components/FormSection.vue'
import FormSelect from '@/shared/presentation/components/FormSelect.vue'
import { useTouchedFields } from '@/shared/presentation/composables/use-touched-fields'

const store = useStore()

const delivery = computed(() => store.state.checkout.draft.delivery as DeliveryDraft)
const errors = computed(
  () => store.state.checkout.deliveryErrors as Partial<Record<DeliveryField, string>>,
)

const identificationTypeOptions = IDENTIFICATION_TYPES.map((type) => ({
  value: type.code,
  label: type.name,
}))

const countryOptions = [...COUNTRIES]
  .sort((left, right) => {
    if (Boolean(left.favorite) !== Boolean(right.favorite)) {
      return left.favorite ? -1 : 1
    }
    return left.name.localeCompare(right.name)
  })
  .map((country) => ({
    value: country.isoCodeA2,
    label: country.name,
  }))

const { markTouched, fieldError } = useTouchedFields<DeliveryField>(errors)

function updateField(field: DeliveryField, value: string) {
  const nextValue =
    field === 'zip' || field === 'identificationNumber' ? onlyDigits(value) : value
  store.dispatch('checkout/updateDelivery', { [field]: nextValue })
}
</script>

<template>
  <FormSection title="Delivery" title-id="delivery-section-title">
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
      <FormSelect
        id="delivery-identificationType"
        label="Identification type"
        required
        placeholder="Select type"
        search-placeholder="Search type…"
        :model-value="delivery.identificationTypeCode"
        :options="identificationTypeOptions"
        :error="fieldError('identificationTypeCode')"
        @update:model-value="updateField('identificationTypeCode', $event)"
        @blur="markTouched('identificationTypeCode')"
      />
      <FormField
        id="delivery-identificationNumber"
        label="Identification number"
        required
        inputmode="numeric"
        :model-value="delivery.identificationNumber"
        placeholder="1234567890"
        :error="fieldError('identificationNumber')"
        @update:model-value="updateField('identificationNumber', $event)"
        @blur="markTouched('identificationNumber')"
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
      <FormSelect
        id="delivery-country"
        label="Country"
        required
        placeholder="Select country"
        search-placeholder="Search country…"
        :model-value="delivery.country"
        :options="countryOptions"
        :error="fieldError('country')"
        @update:model-value="updateField('country', $event)"
        @blur="markTouched('country')"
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
  </FormSection>
</template>
