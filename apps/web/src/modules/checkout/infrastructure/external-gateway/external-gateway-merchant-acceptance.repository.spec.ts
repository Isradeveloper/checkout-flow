import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { getMock, getKeyMock } = vi.hoisted(() => ({
  getMock: vi.fn<(url: string, config?: unknown) => Promise<{ data: unknown }>>(),
  getKeyMock: vi.fn<() => string | null>(),
}))

vi.mock('./external-gateway.client', () => ({
  externalGatewayApi: { get: getMock },
  getExternalGatewayPublicKey: getKeyMock,
}))

import { externalGatewayMerchantAcceptanceRepository } from './external-gateway-merchant-acceptance.repository'

const okPayload = {
  data: {
    presigned_acceptance: { acceptance_token: 'acc-1', permalink: 'https://external-gateway.example/p.pdf' },
    presigned_personal_data_auth: {
      acceptance_token: 'auth-1',
      permalink: 'https://external-gateway.example/a.pdf',
    },
  },
}

describe('externalGatewayMerchantAcceptanceRepository', () => {
  beforeEach(() => {
    getMock.mockReset()
    getKeyMock.mockReset()
    getKeyMock.mockReturnValue('pub_test_123')
  })
  afterEach(() => vi.restoreAllMocks())

  it('maps presigned terms from the provider', async () => {
    getMock.mockResolvedValue({ data: okPayload })
    const result = await externalGatewayMerchantAcceptanceRepository.getAcceptanceTerms()
    expect(getMock).toHaveBeenCalledWith('/merchants/info', {
      headers: { 'x-merchant-public-key': 'pub_test_123' },
    })
    expect(result._unsafeUnwrap()).toEqual({
      endUserPolicy: { acceptanceToken: 'acc-1', permalink: 'https://external-gateway.example/p.pdf' },
      personalDataAuth: { acceptanceToken: 'auth-1', permalink: 'https://external-gateway.example/a.pdf' },
    })
  })

  it('fails when the public key is not configured', async () => {
    getKeyMock.mockReturnValue(null)
    const result = await externalGatewayMerchantAcceptanceRepository.getAcceptanceTerms()
    expect(result._unsafeUnwrapErr().message).toContain('not configured')
    expect(getMock).not.toHaveBeenCalled()
  })

  it('fails when a term is missing from the response', async () => {
    getMock.mockResolvedValue({ data: { data: {} } })
    const result = await externalGatewayMerchantAcceptanceRepository.getAcceptanceTerms()
    expect(result._unsafeUnwrapErr().message).toContain('unavailable')
  })

  it('rejects non-https permalinks', async () => {
    getMock.mockResolvedValue({
      data: {
        data: {
          presigned_acceptance: { acceptance_token: 'a', permalink: 'http://external-gateway.example/p.pdf' },
          presigned_personal_data_auth: {
            acceptance_token: 'b',
            permalink: 'https://external-gateway.example/a.pdf',
          },
        },
      },
    })
    const result = await externalGatewayMerchantAcceptanceRepository.getAcceptanceTerms()
    expect(result.isErr()).toBe(true)
  })

  it('fails generically on provider errors', async () => {
    getMock.mockRejectedValue(new Error('network'))
    const result = await externalGatewayMerchantAcceptanceRepository.getAcceptanceTerms()
    expect(result._unsafeUnwrapErr().message).toContain('unavailable')
  })
})
