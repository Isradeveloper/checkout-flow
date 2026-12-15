import { okAsync, type ResultAsync } from 'neverthrow'
import { isAcceptanceTermsFresh, type AcceptanceTerms } from '../../domain/acceptance'
import type { CheckoutAcceptanceUnavailableError } from '../../domain/errors/checkout.errors'
import type { MerchantAcceptancePort } from '../ports/payment/merchant-acceptance.port'

export type GetAcceptanceTermsInput = {
  cached: AcceptanceTerms | null
  now: number
  /** ExternalGateway acceptance tokens are one-time per charge; bypass TTL cache when paying again. */
  forceRefresh?: boolean
}

export class GetAcceptanceTermsUseCase {
  constructor(private readonly merchantAcceptance: MerchantAcceptancePort) {}

  execute(
    input: GetAcceptanceTermsInput,
  ): ResultAsync<AcceptanceTerms, CheckoutAcceptanceUnavailableError> {
    if (
      !input.forceRefresh &&
      isAcceptanceTermsFresh(input.cached, input.now)
    ) {
      return okAsync(input.cached)
    }

    return this.merchantAcceptance
      .getAcceptanceTerms()
      .map((terms) => ({ ...terms, fetchedAt: input.now }))
  }
}
