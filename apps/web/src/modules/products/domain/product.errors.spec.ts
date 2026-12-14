import { describe, expect, it } from 'vitest'
import { ProductErrorCode, productFetchFailed, productNotFound } from './errors/product.errors'

describe('product errors', () => {
  it('productNotFound exposes NOT_FOUND', () => {
    expect(productNotFound().code).toBe(ProductErrorCode.NOT_FOUND)
  })

  it('productFetchFailed exposes FETCH_FAILED', () => {
    expect(productFetchFailed().code).toBe(ProductErrorCode.FETCH_FAILED)
  })
})
