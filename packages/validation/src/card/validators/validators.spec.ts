import { describe, expect, it } from 'vitest'
import { parseCardExpiry } from '../parsers/index.js'
import { isCardExpiryValid, isCardNumberValid, isCvvValid } from './index.js'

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

  it('rejects Discover even when Luhn-valid', () => {
    expect(isCardNumberValid('6011111111111117')).toBe(false)
  })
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
