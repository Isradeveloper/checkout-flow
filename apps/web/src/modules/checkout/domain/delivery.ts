import { DEFAULT_COUNTRY_ISO_A2 } from '@checkout-flow/catalog'

export type DeliveryDraft = {
  firstName: string
  lastName: string
  email: string
  phone: string
  identificationTypeCode: string
  identificationNumber: string
  address: string
  city: string
  state: string | null
  zip: string | null
  country: string
}

export type DeliveryField = keyof DeliveryDraft

export type DeliveryFieldErrors = Partial<Record<DeliveryField, string>>

export const EMPTY_DELIVERY_DRAFT: DeliveryDraft = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  identificationTypeCode: '',
  identificationNumber: '',
  address: '',
  city: '',
  state: null,
  zip: null,
  country: DEFAULT_COUNTRY_ISO_A2,
}

export function createEmptyDeliveryDraft(): DeliveryDraft {
  return { ...EMPTY_DELIVERY_DRAFT }
}
