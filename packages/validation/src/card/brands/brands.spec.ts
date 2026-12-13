import { describe, expect, it } from 'vitest'
import { detectCardBrand } from './index.js'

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
