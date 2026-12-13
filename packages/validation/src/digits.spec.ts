import { describe, expect, it } from 'vitest'
import { DIGITS_OR_EMPTY_PATTERN, DIGITS_PATTERN, onlyDigits } from './digits.js'

describe('DIGITS_PATTERN', () => {
  it.each(['0', '123', '4111111111111111'])('accepts %s', (value) => {
    expect(DIGITS_PATTERN.test(value)).toBe(true)
  })

  it.each(['', '12a', '12 3'])('rejects %s', (value) => {
    expect(DIGITS_PATTERN.test(value)).toBe(false)
  })
})

describe('DIGITS_OR_EMPTY_PATTERN', () => {
  it.each(['', '0', '123'])('accepts %s', (value) => {
    expect(DIGITS_OR_EMPTY_PATTERN.test(value)).toBe(true)
  })

  it.each(['12a', '12 3'])('rejects %s', (value) => {
    expect(DIGITS_OR_EMPTY_PATTERN.test(value)).toBe(false)
  })
})

describe('onlyDigits', () => {
  it('strips non-digits', () => {
    expect(onlyDigits('4111 1111-1111.1111')).toBe('4111111111111111')
  })
})
