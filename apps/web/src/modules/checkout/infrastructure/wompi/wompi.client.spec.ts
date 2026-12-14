import { afterEach, describe, expect, it, vi } from 'vitest'
import { getWompiPublicKey, wompiApi } from './wompi.client'

describe('wompi.client', () => {
  const original = import.meta.env.VITE_WOMPI_PUBLIC_KEY

  afterEach(() => {
    vi.stubEnv('VITE_WOMPI_PUBLIC_KEY', original ?? '')
    vi.unstubAllEnvs()
  })

  it('exposes a configured axios instance', () => {
    expect(wompiApi.defaults.baseURL).toBe('/wompi-api')
    expect(wompiApi.defaults.timeout).toBe(15_000)
  })

  it('returns the trimmed public key', () => {
    vi.stubEnv('VITE_WOMPI_PUBLIC_KEY', '  pub_test_abc  ')
    expect(getWompiPublicKey()).toBe('pub_test_abc')
  })

  it('returns null when unset or blank', () => {
    vi.stubEnv('VITE_WOMPI_PUBLIC_KEY', '')
    expect(getWompiPublicKey()).toBeNull()
    vi.stubEnv('VITE_WOMPI_PUBLIC_KEY', '   ')
    expect(getWompiPublicKey()).toBeNull()
  })
})
