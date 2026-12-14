import type { ResultAsync } from 'neverthrow'
import type { MerchantAcceptanceTerms } from '../../../domain/acceptance'
import type { CheckoutAcceptanceUnavailableError } from '../../../domain/errors/checkout.errors'

export interface MerchantAcceptancePort {
  getAcceptanceTerms(): ResultAsync<MerchantAcceptanceTerms, CheckoutAcceptanceUnavailableError>
}
