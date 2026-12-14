import {
  DEFAULT_CARD_INSTALLMENTS,
  DEFAULT_COUNTRY_ISO_A2,
  isCardInstallmentOption,
} from '@checkout-flow/catalog'
import { cardNumberLast4, detectCardBrand, type CardBrand } from '@checkout-flow/validation'
import type {
  CheckoutDraftRepositoryPort,
  CheckoutDraftSnapshot,
} from '../application/ports/persistence/checkout-draft.repository.port'
import type { PersistedCardDraft } from '../domain/card'
import {
  isCheckoutFormStep,
  isCheckoutStep,
  type CheckoutFormStep,
  type CheckoutStep,
} from '../domain/checkout-draft'
import { createEmptyDeliveryDraft, type DeliveryDraft } from '../domain/delivery'

const STORAGE_KEY = 'forma-checkout-draft'

type RawCard = Partial<PersistedCardDraft> & {
  number?: string
}

type RawSnapshot = {
  delivery?: Partial<DeliveryDraft>
  card?: RawCard
  step?: string
  formStep?: string
  isModalOpen?: boolean
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function asNullableString(value: unknown): string | null {
  if (value === null) return null
  if (typeof value === 'string') return value
  return null
}

function parseInstallments(value: unknown): number {
  if (typeof value === 'number' && isCardInstallmentOption(value)) return value
  if (typeof value === 'string') {
    const parsed = Number(value)
    if (isCardInstallmentOption(parsed)) return parsed
  }
  return DEFAULT_CARD_INSTALLMENTS
}

function parseDelivery(raw: Partial<DeliveryDraft> | undefined): DeliveryDraft {
  const empty = createEmptyDeliveryDraft()
  if (!raw || typeof raw !== 'object') return empty

  return {
    firstName: asString(raw.firstName),
    lastName: asString(raw.lastName),
    email: asString(raw.email),
    phone: asString(raw.phone),
    identificationTypeCode: asString(raw.identificationTypeCode),
    identificationNumber: asString(raw.identificationNumber),
    address: asString(raw.address),
    city: asString(raw.city),
    state: asNullableString(raw.state),
    zip: asNullableString(raw.zip),
    country: asString(raw.country, DEFAULT_COUNTRY_ISO_A2) || DEFAULT_COUNTRY_ISO_A2,
  }
}

function parseLast4(raw: RawCard): string | null {
  const explicit = asNullableString(raw.last4)
  if (explicit && /^\d{4}$/.test(explicit)) return explicit
  if (typeof raw.number === 'string') return cardNumberLast4(raw.number)
  return null
}

function parseBrand(raw: RawCard): CardBrand | null {
  const explicit = asNullableString(raw.brand)
  if (explicit) return explicit
  if (typeof raw.number === 'string') return detectCardBrand(raw.number)
  return null
}

function parseCard(raw: RawCard | undefined): PersistedCardDraft {
  if (!raw || typeof raw !== 'object') {
    return {
      holderName: '',
      expiry: '',
      last4: null,
      brand: null,
      installments: DEFAULT_CARD_INSTALLMENTS,
    }
  }

  return {
    holderName: asString(raw.holderName),
    expiry: asString(raw.expiry),
    last4: parseLast4(raw),
    brand: parseBrand(raw),
    installments: parseInstallments(raw.installments),
  }
}

function parseStep(value: string | undefined): CheckoutStep {
  return value && isCheckoutStep(value) ? value : 'idle'
}

function parseFormStep(value: string | undefined): CheckoutFormStep {
  return value && isCheckoutFormStep(value) ? value : 'delivery'
}

function writeSnapshot(snapshot: CheckoutDraftSnapshot): void {
  sessionStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      delivery: snapshot.delivery,
      card: {
        holderName: snapshot.card.holderName,
        expiry: snapshot.card.expiry,
        last4: snapshot.card.last4,
        brand: snapshot.card.brand,
        installments: snapshot.card.installments,
      },
      step: snapshot.step,
      formStep: snapshot.formStep,
      isModalOpen: snapshot.isModalOpen,
    }),
  )
}

function hasLegacyCardNumber(card: RawCard | undefined): boolean {
  return Boolean(card && typeof card.number === 'string')
}

export const checkoutDraftRepository: CheckoutDraftRepositoryPort = {
  get(): CheckoutDraftSnapshot | null {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY)
      if (!raw) return null

      const parsed = JSON.parse(raw) as RawSnapshot
      const snapshot: CheckoutDraftSnapshot = {
        delivery: parseDelivery(parsed.delivery),
        card: parseCard(parsed.card),
        step: parseStep(parsed.step),
        formStep: parseFormStep(parsed.formStep),
        isModalOpen: Boolean(parsed.isModalOpen),
      }

      if (hasLegacyCardNumber(parsed.card)) {
        writeSnapshot(snapshot)
      }

      return snapshot
    } catch {
      return null
    }
  },

  save(snapshot: CheckoutDraftSnapshot): void {
    try {
      writeSnapshot(snapshot)
    } catch {
      /* Session storage may be unavailable. */
    }
  },

  clear(): void {
    try {
      sessionStorage.removeItem(STORAGE_KEY)
    } catch {
      /* Session storage may be unavailable. */
    }
  },
}
