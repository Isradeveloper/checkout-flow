import { describe, expect, it } from 'vitest'
import { isPhoneE164Spaced, PHONE_E164_SPACED_PATTERN } from './phone.js'

describe('PHONE_E164_SPACED_PATTERN', () => {
  it.each(['+57 3001234567', '+1 5551234567', '+44 7911123456'])(
    'accepts %s',
    (value) => {
      expect(PHONE_E164_SPACED_PATTERN.test(value)).toBe(true)
      expect(isPhoneE164Spaced(value)).toBe(true)
    },
  )

  it.each([
    '3001234567',
    '+573001234567',
    '+57-3001234567',
    '+57 300 123 4567',
    '+057 3001234567',
    '+ 57 3001234567',
  ])('rejects %s', (value) => {
    expect(PHONE_E164_SPACED_PATTERN.test(value)).toBe(false)
  })
})
