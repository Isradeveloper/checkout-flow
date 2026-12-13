export type DeliveryDraft = {
  firstName: string
  lastName: string
  email: string
  phone: string
  address: string
  city: string
  state: string | null
  zip: string | null
  country: string | null
}

export type DeliveryField = keyof DeliveryDraft

export type DeliveryFieldErrors = Partial<Record<DeliveryField, string>>

export const EMPTY_DELIVERY_DRAFT: DeliveryDraft = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  state: null,
  zip: null,
  country: null,
}

export function createEmptyDeliveryDraft(): DeliveryDraft {
  return { ...EMPTY_DELIVERY_DRAFT }
}
