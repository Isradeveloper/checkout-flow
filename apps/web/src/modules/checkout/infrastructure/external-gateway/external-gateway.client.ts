import axios from 'axios'

/** Bound every provider call so a slow gateway cannot hang the checkout UI. */
const EXTERNAL_GATEWAY_TIMEOUT_MS = 15_000

export const externalGatewayApi = axios.create({
  baseURL: '/external-gateway-api',
  timeout: EXTERNAL_GATEWAY_TIMEOUT_MS,
})

export function getExternalGatewayPublicKey(): string | null {
  const key = import.meta.env.VITE_EXTERNAL_GATEWAY_PUBLIC_KEY?.trim()
  return key || null
}
