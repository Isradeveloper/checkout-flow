import axios from 'axios'
import { EncryptJWT, importSPKI } from 'jose'
import { ResultAsync, errAsync } from 'neverthrow'
import type {
  CardTokenizerPort,
  TokenizeCardInput,
} from '../../application/ports/payment/card-tokenizer.port'
import { isCardTokenId, type CardToken } from '../../domain/card-token'
import {
  checkoutCardTokenizationFailed,
  type CheckoutCardTokenizationError,
} from '../../domain/errors/checkout.errors'
import { getExternalGatewayPublicKey, externalGatewayApi } from './external-gateway.client'

type TokenizationKeyResponse = {
  data?: { publicKey?: string }
}

type CreateCardTokenResponse = {
  data?: { id?: string }
}

let cachedTokenizationKey: string | null = null

const PROVIDER_UNAVAILABLE_MESSAGE = 'Card provider is unavailable. Try again in a moment.'
const CARD_REJECTED_MESSAGE = 'We could not verify your card. Check the details and try again.'

async function fetchTokenizationKey(publicKey: string): Promise<string> {
  if (cachedTokenizationKey) return cachedTokenizationKey

  const { data } = await externalGatewayApi.get<TokenizationKeyResponse>('/tokens/keys/tokenization', {
    headers: { Authorization: `Bearer ${publicKey}` },
  })

  const pem = data?.data?.publicKey
  if (!pem) throw new Error('Tokenization key missing from provider response')

  cachedTokenizationKey = pem

  return pem
}

/**
 * Builds the compact JWE the provider expects: RSA-OAEP-256 key wrap, A256GCM content.
 * Card data is only ever a plaintext argument here — never logged or returned.
 */
async function encryptCardPayload(input: TokenizeCardInput, tokenizationKeyPem: string) {
  const [expMonth, expYear] = input.expiry.split('/')
  const key = await importSPKI(tokenizationKeyPem, 'RSA-OAEP-256')

  return new EncryptJWT({
    number: input.number,
    cvc: input.cvv,
    exp_month: expMonth,
    exp_year: expYear,
    card_holder: input.holderName.trim(),
  })
    .setProtectedHeader({ alg: 'RSA-OAEP-256', enc: 'A256GCM' })
    .encrypt(key)
}

async function tokenizeWithProvider(input: TokenizeCardInput, publicKey: string): Promise<string> {
  const tokenizationKey = await fetchTokenizationKey(publicKey)
  const payload = await encryptCardPayload(input, tokenizationKey)

  const { data } = await externalGatewayApi.post<CreateCardTokenResponse>(
    '/tokens/cards',
    { payload },
    { headers: { Authorization: `Bearer ${publicKey}` } },
  )

  const id = data?.data?.id
  if (!isCardTokenId(id)) throw new Error('Card token missing from provider response')
  return id
}

function mapTokenizationError(error: unknown): CheckoutCardTokenizationError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status

    if (!status || status >= 500) {
      return checkoutCardTokenizationFailed(PROVIDER_UNAVAILABLE_MESSAGE)
    }
  }

  return checkoutCardTokenizationFailed(CARD_REJECTED_MESSAGE)
}

export const externalGatewayCardTokenizerRepository: CardTokenizerPort = {
  tokenize(input: TokenizeCardInput): ResultAsync<CardToken, CheckoutCardTokenizationError> {
    const publicKey = getExternalGatewayPublicKey()
    if (!publicKey) {
      return errAsync(checkoutCardTokenizationFailed('Card payments are not configured'))
    }

    return ResultAsync.fromPromise(
      tokenizeWithProvider(input, publicKey),
      mapTokenizationError,
    ).map((id) => ({ id }))
  },
}

export function resetExternalGatewayTokenizationKeyCacheForTests(): void {
  cachedTokenizationKey = null
}
