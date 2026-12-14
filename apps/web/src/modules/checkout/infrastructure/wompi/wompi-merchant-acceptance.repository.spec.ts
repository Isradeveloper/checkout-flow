import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { getMock, getKeyMock } = vi.hoisted(() => ({
  getMock: vi.fn<(url: string, config?: unknown) => Promise<{ data: unknown }>>(),
  getKeyMock: vi.fn<() => string | null>(),
}))

vi.mock('./wompi.client', () => ({
  wompiApi: { get: getMock },
  getWompiPublicKey: getKeyMock,
}))

import { wompiMerchantAcceptanceRepository } from './wompi-merchant-acceptance.repository'

const okPayload = {
  data: {
    presigned_acceptance: { acceptance_token: 'acc-1', permalink: 'https://wompi.co/p.pdf' },
    presigned_personal_data_auth: {
      acceptance_token: 'auth-1',
      permalink: 'https://wompi.co/a.pdf',
    },
  },
}

describe('wompiMerchantAcceptanceRepository', () => {
  beforeEach(() => {
    getMock.mockReset()
    getKeyMock.mockReset()
    getKeyMock.mockReturnValue('pub_test_123')
  })
  afterEach(() => vi.restoreAllMocks())

  it('maps presigned terms from the provider', async () => {
    getMock.mockResolvedValue({ data: okPayload })
    const result = await wompiMerchantAcceptanceRepository.getAcceptanceTerms()
    expect(getMock).toHaveBeenCalledWith('/merchants/info', {
      headers: { 'x-merchant-public-key': 'pub_test_123' },
    })
    expect(result._unsafeUnwrap()).toEqual({
      endUserPolicy: { acceptanceToken: 'acc-1', permalink: 'https://wompi.co/p.pdf' },
      personalDataAuth: { acceptanceToken: 'auth-1', permalink: 'https://wompi.co/a.pdf' },
    })
  })

  it('fails when the public key is not configured', async () => {
    getKeyMock.mockReturnValue(null)
    const result = await wompiMerchantAcceptanceRepository.getAcceptanceTerms()
    expect(result._unsafeUnwrapErr().message).toContain('not configured')
    expect(getMock).not.toHaveBeenCalled()
  })

  it('fails when a term is missing from the response', async () => {
    getMock.mockResolvedValue({ data: { data: {} } })
    const result = await wompiMerchantAcceptanceRepository.getAcceptanceTerms()
    expect(result._unsafeUnwrapErr().message).toContain('unavailable')
  })

  it('rejects non-https permalinks', async () => {
    getMock.mockResolvedValue({
      data: {
        data: {
          presigned_acceptance: { acceptance_token: 'a', permalink: 'http://wompi.co/p.pdf' },
          presigned_personal_data_auth: {
            acceptance_token: 'b',
            permalink: 'https://wompi.co/a.pdf',
          },
        },
      },
    })
    const result = await wompiMerchantAcceptanceRepository.getAcceptanceTerms()
    expect(result.isErr()).toBe(true)
  })

  it('fails generically on provider errors', async () => {
    getMock.mockRejectedValue(new Error('network'))
    const result = await wompiMerchantAcceptanceRepository.getAcceptanceTerms()
    expect(result._unsafeUnwrapErr().message).toContain('unavailable')
  })
})
