import { okAsync, type ResultAsync } from 'neverthrow'
import { isAcceptanceTermsFresh, type AcceptanceTerms } from '../../domain/acceptance'
import type { CheckoutAcceptanceUnavailableError } from '../../domain/errors/checkout.errors'
import type { MerchantAcceptancePort } from '../ports/payment/merchant-acceptance.port'

export type GetAcceptanceTermsInput = {
  cached: AcceptanceTerms | null
  now: number
}

export class GetAcceptanceTermsUseCase {
  constructor(private readonly merchantAcceptance: MerchantAcceptancePort) {}

  execute(
    input: GetAcceptanceTermsInput,
  ): ResultAsync<AcceptanceTerms, CheckoutAcceptanceUnavailableError> {
    if (isAcceptanceTermsFresh(input.cached, input.now)) {
      return okAsync(input.cached)
    }

    return this.merchantAcceptance
      .getAcceptanceTerms()
      .map((terms) => ({ ...terms, fetchedAt: input.now }))
  }
}
