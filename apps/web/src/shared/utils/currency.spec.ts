import { describe, expect, it } from 'vitest'
import { formatCOP } from './currency'

describe('formatCOP', () => {
  it('formats whole amounts in COP', () => {
    expect(formatCOP(1000)).toContain('1.000')
    expect(formatCOP(0)).toContain('0')
  })

  it('rounds fractional amounts to zero decimals', () => {
    expect(formatCOP(1500.9)).toContain('1.501')
  })
})
