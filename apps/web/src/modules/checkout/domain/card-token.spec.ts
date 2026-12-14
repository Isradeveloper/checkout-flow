import { describe, expect, it } from 'vitest'
import { isCardTokenId } from './card-token'

describe('isCardTokenId', () => {
  it.each(['tok_abc', 'tok_stagtest_abc123', 'tok_A1_'])('accepts %s', (value) => {
    expect(isCardTokenId(value)).toBe(true)
  })

  it.each(['not-a-token', '', 'tok_', 'tok-abc', 'TOM_abc', null, undefined, 123, {}])(
    'rejects %s',
    (value) => {
      expect(isCardTokenId(value)).toBe(false)
    },
  )
})
