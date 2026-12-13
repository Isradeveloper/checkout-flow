import type { CardBrand } from '@checkout-flow/validation'
import type { PaymentProvider } from '@tabler/payments-vue'

export type CardBrandIcon = {
  brand: CardBrand
  slug: PaymentProvider
  label: string
}

/** Brands we can render with Tabler logos (stable row order). */
export const CARD_BRAND_ICONS: readonly CardBrandIcon[] = [
  { brand: 'visa', slug: 'visa', label: 'Visa' },
  { brand: 'mastercard', slug: 'mastercard', label: 'Mastercard' },
  { brand: 'american-express', slug: 'americanexpress', label: 'American Express' },
  { brand: 'diners-club', slug: 'dinersclub', label: 'Diners Club' },
  { brand: 'discover', slug: 'discover', label: 'Discover' },
  { brand: 'jcb', slug: 'jcb', label: 'JCB' },
  { brand: 'unionpay', slug: 'unionpay', label: 'UnionPay' },
  { brand: 'maestro', slug: 'maestro', label: 'Maestro' },
  { brand: 'elo', slug: 'elo', label: 'Elo' },
  { brand: 'mir', slug: 'mir', label: 'Mir' },
] as const

const iconByBrand = new Map(CARD_BRAND_ICONS.map((item) => [item.brand, item]))

export function getCardBrandIcon(brand: CardBrand | null): CardBrandIcon | null {
  if (!brand) return null
  return iconByBrand.get(brand) ?? null
}
