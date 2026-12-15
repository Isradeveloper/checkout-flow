import { compactDecrypt, exportSPKI, generateKeyPair } from 'jose'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  externalGatewayCardTokenizerRepository,
  resetExternalGatewayTokenizationKeyCacheForTests,
} from './external-gateway-card-tokenizer.repository'

const { getMock, postMock } = vi.hoisted(() => ({
  getMock: vi.fn<(url: string, config?: unknown) => Promise<{ data: unknown }>>(),
  postMock: vi.fn<(url: string, body: unknown, config?: unknown) => Promise<{ data: unknown }>>(),
}))

vi.mock('./external-gateway.client', () => ({
  externalGatewayApi: { get: getMock, post: postMock },
  getExternalGatewayPublicKey: () => 'pub_test_123',
}))

const CARD = {
  number: '4111111111111111',
  holderName: ' Ada Lovelace ',
  expiry: '12/35',
  cvv: '123',
}

function httpError(status: number) {
  return Object.assign(new Error(`Request failed with status ${status}`), {
    isAxiosError: true,
    response: { status, data: { error: { messages: { number: ['raw provider text'] } } } },
  })
}

describe('externalGatewayCardTokenizerRepository', () => {
  beforeEach(() => {
    resetExternalGatewayTokenizationKeyCacheForTests()
    getMock.mockReset()
    postMock.mockReset()
  })

  it('encrypts card data as a JWE and returns the provider token id', async () => {
    const { publicKey, privateKey } = await generateKeyPair('RSA-OAEP-256', {
      modulusLength: 2048,
      extractable: true,
    })
    getMock.mockResolvedValue({ data: { data: { publicKey: await exportSPKI(publicKey) } } })
    postMock.mockResolvedValue({ data: { status: 'CREATED', data: { id: 'tok_stagtest_abc' } } })

    const result = await externalGatewayCardTokenizerRepository.tokenize(CARD)

    expect(result._unsafeUnwrap()).toEqual({ id: 'tok_stagtest_abc' })

    expect(getMock).toHaveBeenCalledWith('/tokens/keys/tokenization', {
      headers: { Authorization: 'Bearer pub_test_123' },
    })

    const call = postMock.mock.calls[0]
    if (!call) throw new Error('tokenization POST was not called')
    const [url, body, config] = call

    expect(url).toBe('/tokens/cards')
    expect(config).toEqual({ headers: { Authorization: 'Bearer pub_test_123' } })

    // The PAN must not appear anywhere in the request, only inside the encrypted payload.
    expect(JSON.stringify(body)).not.toContain(CARD.number)
    expect(JSON.stringify(body)).not.toContain(CARD.cvv)

    const { protectedHeader, plaintext } = await compactDecrypt(
      (body as { payload: string }).payload,
      privateKey,
    )
    expect(protectedHeader).toMatchObject({ alg: 'RSA-OAEP-256', enc: 'A256GCM' })
    expect(JSON.parse(new TextDecoder().decode(plaintext))).toMatchObject({
      number: CARD.number,
      cvc: CARD.cvv,
      exp_month: '12',
      exp_year: '35',
      card_holder: 'Ada Lovelace',
    })
  })

  it('caches the tokenization key across calls', async () => {
    const { publicKey } = await generateKeyPair('RSA-OAEP-256', {
      modulusLength: 2048,
      extractable: true,
    })
    getMock.mockResolvedValue({ data: { data: { publicKey: await exportSPKI(publicKey) } } })
    postMock.mockResolvedValue({ data: { data: { id: 'tok_stagtest_abc' } } })

    await externalGatewayCardTokenizerRepository.tokenize(CARD)
    await externalGatewayCardTokenizerRepository.tokenize(CARD)

    expect(getMock).toHaveBeenCalledTimes(1)
    expect(postMock).toHaveBeenCalledTimes(2)
  })

  it('maps provider rejections to a generic error without leaking provider details', async () => {
    const { publicKey } = await generateKeyPair('RSA-OAEP-256', {
      modulusLength: 2048,
      extractable: true,
    })
    getMock.mockResolvedValue({ data: { data: { publicKey: await exportSPKI(publicKey) } } })
    postMock.mockRejectedValue(httpError(422))

    const result = await externalGatewayCardTokenizerRepository.tokenize(CARD)

    const error = result._unsafeUnwrapErr()
    expect(error.code).toBe('CHECKOUT_CARD_TOKENIZATION_FAILED')
    expect(error.message).toBe('We could not verify your card. Check the details and try again.')
    expect(error.message).not.toContain('raw provider text')
  })

  it('reports provider outages as retryable', async () => {
    const { publicKey } = await generateKeyPair('RSA-OAEP-256', {
      modulusLength: 2048,
      extractable: true,
    })
    getMock.mockResolvedValue({ data: { data: { publicKey: await exportSPKI(publicKey) } } })
    postMock.mockRejectedValue(httpError(503))

    const result = await externalGatewayCardTokenizerRepository.tokenize(CARD)

    expect(result._unsafeUnwrapErr().message).toBe(
      'Card provider is unavailable. Try again in a moment.',
    )
  })

  it('rejects a provider response without a valid token id', async () => {
    const { publicKey } = await generateKeyPair('RSA-OAEP-256', {
      modulusLength: 2048,
      extractable: true,
    })
    getMock.mockResolvedValue({ data: { data: { publicKey: await exportSPKI(publicKey) } } })
    postMock.mockResolvedValue({ data: { data: { id: 'not-a-token' } } })

    const result = await externalGatewayCardTokenizerRepository.tokenize(CARD)

    expect(result.isErr()).toBe(true)
  })
})
