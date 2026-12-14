import { ResultAsync, errAsync } from 'neverthrow'
import type { MerchantAcceptancePort } from '../../application/ports/payment/merchant-acceptance.port'
import type { AcceptanceTerm, MerchantAcceptanceTerms } from '../../domain/acceptance'
import {
  checkoutAcceptanceUnavailable,
  type CheckoutAcceptanceUnavailableError,
} from '../../domain/errors/checkout.errors'
import { getWompiPublicKey, wompiApi } from './wompi.client'

type PresignedAcceptanceDto = {
  acceptance_token?: string
  permalink?: string
}

type MerchantInfoResponse = {
  data?: {
    presigned_acceptance?: PresignedAcceptanceDto
    presigned_personal_data_auth?: PresignedAcceptanceDto
  }
}

const UNAVAILABLE_MESSAGE = 'Payment terms are unavailable. Try again.'

function toAcceptanceTerm(dto: PresignedAcceptanceDto | undefined): AcceptanceTerm {
  const acceptanceToken = dto?.acceptance_token
  const permalink = dto?.permalink

  if (!acceptanceToken || !permalink) {
    throw new Error('Acceptance term missing from provider response')
  }

  if (new URL(permalink).protocol !== 'https:') {
    throw new Error('Acceptance permalink must use https')
  }

  return { acceptanceToken, permalink }
}

function toMerchantTerms(response: MerchantInfoResponse): MerchantAcceptanceTerms {
  return {
    endUserPolicy: toAcceptanceTerm(response.data?.presigned_acceptance),
    personalDataAuth: toAcceptanceTerm(response.data?.presigned_personal_data_auth),
  }
}

export const wompiMerchantAcceptanceRepository: MerchantAcceptancePort = {
  getAcceptanceTerms(): ResultAsync<MerchantAcceptanceTerms, CheckoutAcceptanceUnavailableError> {
    const publicKey = getWompiPublicKey()
    if (!publicKey) {
      return errAsync(checkoutAcceptanceUnavailable('Payment terms are not configured'))
    }

    return ResultAsync.fromPromise(
      wompiApi
        .get<MerchantInfoResponse>('/merchants/info', {
          headers: { 'x-merchant-public-key': publicKey },
        })
        .then(({ data }) => toMerchantTerms(data)),
      () => checkoutAcceptanceUnavailable(UNAVAILABLE_MESSAGE),
    )
  },
}
