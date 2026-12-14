import { err, ok, type Result } from 'neverthrow'
import {
  checkoutTermsNotAccepted,
  type CheckoutTermsNotAcceptedError,
} from './errors/checkout.errors'

/** Provider acceptance tokens expire (about one hour); refetch before they go stale. */
export const ACCEPTANCE_TERMS_MAX_AGE_MS = 30 * 60 * 1000

export type AcceptanceTerm = {
  acceptanceToken: string
  permalink: string
}

export type MerchantAcceptanceTerms = {
  endUserPolicy: AcceptanceTerm
  personalDataAuth: AcceptanceTerm
}

export type AcceptanceTerms = MerchantAcceptanceTerms & {
  fetchedAt: number
}

export type AcceptanceState = {
  endUserPolicy: boolean
  personalDataAuth: boolean
}

export type AcceptanceTermKey = keyof AcceptanceState

export const EMPTY_ACCEPTANCE_STATE: AcceptanceState = {
  endUserPolicy: false,
  personalDataAuth: false,
}

export function isAcceptanceTermsFresh(
  terms: AcceptanceTerms | null,
  now: number,
): terms is AcceptanceTerms {
  return terms !== null && now - terms.fetchedAt < ACCEPTANCE_TERMS_MAX_AGE_MS
}

export type AcceptancePayload = {
  acceptanceToken: string
  acceptPersonalAuth: string
}

export function buildAcceptancePayload(
  terms: AcceptanceTerms | null,
  accepted: AcceptanceState,
): Result<AcceptancePayload, CheckoutTermsNotAcceptedError> {
  if (!terms || !accepted.endUserPolicy || !accepted.personalDataAuth) {
    return err(checkoutTermsNotAccepted())
  }

  return ok({
    acceptanceToken: terms.endUserPolicy.acceptanceToken,
    acceptPersonalAuth: terms.personalDataAuth.acceptanceToken,
  })
}
