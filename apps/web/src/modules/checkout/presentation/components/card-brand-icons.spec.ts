import { describe, expect, it } from 'vitest'
import { CARD_BRAND_ICONS, getCardBrandIcon } from './card-brand-icons'

describe('card-brand-icons', () => {
  it('only exposes accepted brands', () => {
    const brands = CARD_BRAND_ICONS.map((icon) => icon.brand)
    expect(brands).toContain('visa')
    expect(brands).toContain('mastercard')
    expect(brands).toContain('american-express')
    expect(brands.length).toBeLessThanOrEqual(3)
  })

  it('resolves icons for accepted brands', () => {
    expect(getCardBrandIcon('visa')?.label).toBe('Visa')
    expect(getCardBrandIcon('mastercard')?.slug).toBe('mastercard')
  })

  it('returns null for null or non-accepted brands', () => {
    expect(getCardBrandIcon(null)).toBeNull()
    expect(getCardBrandIcon('diners-club')).toBeNull()
    expect(getCardBrandIcon('discover')).toBeNull()
  })
})
