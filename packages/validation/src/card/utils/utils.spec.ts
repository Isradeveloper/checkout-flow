import { describe, expect, it } from 'vitest'
import { cardNumberLast4, formatCardExpiryInput, formatCardNumberInput } from './index.js'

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

describe('cardNumberLast4', () => {
  it('returns the last 4 digits', () => {
    expect(cardNumberLast4('4111111111111111')).toBe('1111')
    expect(cardNumberLast4('4111 1111 1111 1111')).toBe('1111')
  })

  it('returns null when fewer than 4 digits', () => {
    expect(cardNumberLast4('411')).toBeNull()
    expect(cardNumberLast4('')).toBeNull()
  })
})
