import { describe, expect, it } from 'vitest'
import {
  ACCEPTANCE_TERMS_MAX_AGE_MS,
  buildAcceptancePayload,
  isAcceptanceTermsFresh,
  type AcceptanceTerms,
} from './acceptance'

const NOW = 1_800_000_000_000

function terms(overrides: Partial<AcceptanceTerms> = {}): AcceptanceTerms {
  return {
    endUserPolicy: {
      acceptanceToken: 'eyJ.policy',
      permalink: 'https://external-gateway.example/terms.pdf',
    },
    personalDataAuth: {
      acceptanceToken: 'eyJ.personal',
      permalink: 'https://external-gateway.example/personal.pdf',
    },
    fetchedAt: NOW,
    ...overrides,
  }
}

describe('isAcceptanceTermsFresh', () => {
  it('is false when nothing is cached', () => {
    expect(isAcceptanceTermsFresh(null, NOW)).toBe(false)
  })

  it('is true within the max age window', () => {
    expect(isAcceptanceTermsFresh(terms(), NOW + ACCEPTANCE_TERMS_MAX_AGE_MS - 1)).toBe(true)
  })

  it('is false once the max age is reached', () => {
    expect(isAcceptanceTermsFresh(terms(), NOW + ACCEPTANCE_TERMS_MAX_AGE_MS)).toBe(false)
  })
})

describe('buildAcceptancePayload', () => {
  it('maps both provider tokens when both contracts are accepted', () => {
    const result = buildAcceptancePayload(terms(), {
      endUserPolicy: true,
      personalDataAuth: true,
    })

    expect(result._unsafeUnwrap()).toEqual({
      acceptanceToken: 'eyJ.policy',
      acceptPersonalAuth: 'eyJ.personal',
    })
  })

  it('rejects when either checkbox is not checked', () => {
    const onlyPolicy = buildAcceptancePayload(terms(), {
      endUserPolicy: true,
      personalDataAuth: false,
    })
    const onlyPersonal = buildAcceptancePayload(terms(), {
      endUserPolicy: false,
      personalDataAuth: true,
    })

    expect(onlyPolicy.isErr()).toBe(true)
    expect(onlyPersonal.isErr()).toBe(true)
    expect(onlyPolicy._unsafeUnwrapErr().code).toBe('CHECKOUT_TERMS_NOT_ACCEPTED')
  })

  it('rejects when terms were never loaded', () => {
    const result = buildAcceptancePayload(null, {
      endUserPolicy: true,
      personalDataAuth: true,
    })

    expect(result.isErr()).toBe(true)
  })
})
