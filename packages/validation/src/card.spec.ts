import { describe, expect, it } from 'vitest'
import {
  detectCardBrand,
  formatCardExpiryInput,
  formatCardNumberInput,
  isCardExpiryValid,
  isCardNumberValid,
  isCvvValid,
  parseCardExpiry,
} from './card.js'

describe('detectCardBrand', () => {
  it.each([
    ['4111111111111111', 'visa'],
    ['4111 1111 1111 1111', 'visa'],
    ['4111', 'visa'],
    ['5555555555554444', 'mastercard'],
    ['2223000048410010', 'mastercard'],
    ['378282246310005', 'american-express'],
    ['6011111111111117', 'discover'],
  ] as const)('detects %s as %s', (pan, brand) => {
    expect(detectCardBrand(pan)).toBe(brand)
  })

  it.each([
    '',
    '1234',
    'abcd',
    '4111111111111112', // Visa length + bad Luhn
    '6011111111111118', // Discover length + bad Luhn
  ])('returns null for %s', (value) => {
    expect(detectCardBrand(value)).toBeNull()
  })
})

describe('isCardNumberValid', () => {
  it.each(['4111111111111111', '5555555555554444', '378282246310005'])(
    'accepts known test PAN %s',
    (pan) => {
      expect(isCardNumberValid(pan)).toBe(true)
    },
  )

  it('accepts Visa test number with spaces', () => {
    expect(isCardNumberValid('4111 1111 1111 1111')).toBe(true)
  })

  it.each(['4111111111111112', '1234567890123456', '411111111111', 'abcd', ''])(
    'rejects %s',
    (value) => {
      expect(isCardNumberValid(value)).toBe(false)
    },
  )
})

describe('isCvvValid', () => {
  it.each(['123', '1234'])('accepts %s', (cvv) => {
    expect(isCvvValid(cvv)).toBe(true)
  })

  it.each(['12', '12345', '12a', ''])('rejects %s', (cvv) => {
    expect(isCvvValid(cvv)).toBe(false)
  })
})

describe('parseCardExpiry / isCardExpiryValid', () => {
  it('parses MM/YY', () => {
    expect(parseCardExpiry('12/26')).toEqual({ month: 12, year: 2026 })
  })

  it('rejects invalid formats', () => {
    expect(parseCardExpiry('13/26')).toBeNull()
    expect(parseCardExpiry('1/26')).toBeNull()
    expect(parseCardExpiry('12-26')).toBeNull()
  })

  it('accepts current month', () => {
    const now = new Date(2026, 2, 15) // Mar 15, 2026
    expect(isCardExpiryValid('03/26', now)).toBe(true)
  })

  it('rejects past months', () => {
    const now = new Date(2026, 2, 1) // Mar 1, 2026
    expect(isCardExpiryValid('02/26', now)).toBe(false)
  })

  it('accepts future months', () => {
    const now = new Date(2026, 2, 1)
    expect(isCardExpiryValid('04/27', now)).toBe(true)
  })
})

describe('formatCardNumberInput', () => {
  it('formats Visa in groups of 4', () => {
    expect(formatCardNumberInput('4111111111111111')).toBe('4111 1111 1111 1111')
  })

  it('formats Amex with 4-6-5 gaps', () => {
    expect(formatCardNumberInput('378282246310005')).toBe('3782 822463 10005')
  })

  it('formats while typing and strips non-digits', () => {
    expect(formatCardNumberInput('4111a111')).toBe('4111 111')
  })
})

describe('formatCardExpiryInput', () => {
  it('inserts slash after month digits', () => {
    expect(formatCardExpiryInput('1')).toBe('1')
    expect(formatCardExpiryInput('12')).toBe('12')
    expect(formatCardExpiryInput('122')).toBe('12/2')
    expect(formatCardExpiryInput('1226')).toBe('12/26')
    expect(formatCardExpiryInput('12/26extra')).toBe('12/26')
  })
})
