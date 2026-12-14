import axios from 'axios'

/** Bound every provider call so a slow gateway cannot hang the checkout UI. */
const WOMPI_TIMEOUT_MS = 15_000

export const wompiApi = axios.create({
  baseURL: '/wompi-api',
  timeout: WOMPI_TIMEOUT_MS,
})

export function getWompiPublicKey(): string | null {
  const key = import.meta.env.VITE_WOMPI_PUBLIC_KEY?.trim()
  return key || null
}
