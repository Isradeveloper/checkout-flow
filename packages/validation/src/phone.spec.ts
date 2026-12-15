import { describe, expect, it } from 'vitest'
import { isPhoneE164, PHONE_E164_PATTERN } from './phone.js'

describe('PHONE_E164_PATTERN', () => {
  it.each([
    '+57382949849',
    '+573001234567',
    '+15551234567',
    '+447911123456',
  ])('accepts %s', (value) => {
    expect(PHONE_E164_PATTERN.test(value)).toBe(true)
    expect(isPhoneE164(value)).toBe(true)
  })

  it.each([
    '3001234567',
    '+57 3001234567',
    '+57 300 123 4567',
    '+57382949849 ',
    ' +57382949849',
    '+57-3001234567',
    '+0573001234567',
    '+ 573001234567',
  ])('rejects %s', (value) => {
    expect(PHONE_E164_PATTERN.test(value)).toBe(false)
  })

  it('rejects spaced numbers through isPhoneE164', () => {
    expect(isPhoneE164('+57 3001234567')).toBe(false)
    expect(isPhoneE164('+57 300 123 4567')).toBe(false)
  })

  it('trims surrounding whitespace through isPhoneE164', () => {
    expect(isPhoneE164('  +573001234567  ')).toBe(true)
  })
})
