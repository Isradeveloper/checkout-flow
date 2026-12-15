import { okAsync } from 'neverthrow'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AcceptanceTerms, MerchantAcceptanceTerms } from '../../domain/acceptance'
import type { MerchantAcceptancePort } from '../ports/payment/merchant-acceptance.port'
import { GetAcceptanceTermsUseCase } from './get-acceptance-terms.use-case'

const NOW = 1_800_000_000_000

const providerTerms: MerchantAcceptanceTerms = {
  endUserPolicy: { acceptanceToken: 'eyJ.policy', permalink: 'https://external-gateway.example/terms.pdf' },
  personalDataAuth: { acceptanceToken: 'eyJ.personal', permalink: 'https://external-gateway.example/personal.pdf' },
}

describe('GetAcceptanceTermsUseCase', () => {
  let getAcceptanceTerms: ReturnType<typeof vi.fn<MerchantAcceptancePort['getAcceptanceTerms']>>
  let useCase: GetAcceptanceTermsUseCase

  beforeEach(() => {
    getAcceptanceTerms = vi.fn<MerchantAcceptancePort['getAcceptanceTerms']>(() =>
      okAsync(providerTerms),
    )
    useCase = new GetAcceptanceTermsUseCase({ getAcceptanceTerms })
  })

  it('fetches from the provider when nothing is cached and stamps fetchedAt', async () => {
    const result = await useCase.execute({ cached: null, now: NOW })

    expect(getAcceptanceTerms).toHaveBeenCalledTimes(1)
    expect(result._unsafeUnwrap()).toEqual({ ...providerTerms, fetchedAt: NOW })
  })

  it('reuses fresh cached terms without calling the provider', async () => {
    const cached: AcceptanceTerms = { ...providerTerms, fetchedAt: NOW - 1000 }

    const result = await useCase.execute({ cached, now: NOW })

    expect(getAcceptanceTerms).not.toHaveBeenCalled()
    expect(result._unsafeUnwrap()).toBe(cached)
  })

  it('refetches fresh cached terms when forceRefresh is set', async () => {
    const cached: AcceptanceTerms = { ...providerTerms, fetchedAt: NOW - 1000 }

    const result = await useCase.execute({
      cached,
      now: NOW,
      forceRefresh: true,
    })

    expect(getAcceptanceTerms).toHaveBeenCalledTimes(1)
    expect(result._unsafeUnwrap().fetchedAt).toBe(NOW)
  })

  it('refetches once cached terms are stale', async () => {
    const cached: AcceptanceTerms = { ...providerTerms, fetchedAt: NOW - 60 * 60 * 1000 }

    const result = await useCase.execute({ cached, now: NOW })

    expect(getAcceptanceTerms).toHaveBeenCalledTimes(1)
    expect(result._unsafeUnwrap().fetchedAt).toBe(NOW)
  })
})
