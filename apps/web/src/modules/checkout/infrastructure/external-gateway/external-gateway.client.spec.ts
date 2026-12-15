import { afterEach, describe, expect, it, vi } from 'vitest'
import { getExternalGatewayPublicKey, externalGatewayApi } from './external-gateway.client'

describe('external-gateway.client', () => {
  const original = import.meta.env.VITE_EXTERNAL_GATEWAY_PUBLIC_KEY

  afterEach(() => {
    vi.stubEnv('VITE_EXTERNAL_GATEWAY_PUBLIC_KEY', original ?? '')
    vi.unstubAllEnvs()
  })

  it('exposes a configured axios instance', () => {
    expect(externalGatewayApi.defaults.baseURL).toBe('/external-gateway-api')
    expect(externalGatewayApi.defaults.timeout).toBe(15_000)
  })

  it('returns the trimmed public key', () => {
    vi.stubEnv('VITE_EXTERNAL_GATEWAY_PUBLIC_KEY', '  pub_test_abc  ')
    expect(getExternalGatewayPublicKey()).toBe('pub_test_abc')
  })

  it('returns null when unset or blank', () => {
    vi.stubEnv('VITE_EXTERNAL_GATEWAY_PUBLIC_KEY', '')
    expect(getExternalGatewayPublicKey()).toBeNull()
    vi.stubEnv('VITE_EXTERNAL_GATEWAY_PUBLIC_KEY', '   ')
    expect(getExternalGatewayPublicKey()).toBeNull()
  })
})
