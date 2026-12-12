export const ProductErrorCode = {
  NOT_FOUND: 'PRODUCT_NOT_FOUND',
  FETCH_FAILED: 'PRODUCT_FETCH_FAILED',
} as const

export type ProductErrorCode = (typeof ProductErrorCode)[keyof typeof ProductErrorCode]

export type ProductError = {
  code: ProductErrorCode
  message: string
}

export const productNotFound = (): ProductError => ({
  code: ProductErrorCode.NOT_FOUND,
  message: 'Product not found',
})

export const productFetchFailed = (): ProductError => ({
  code: ProductErrorCode.FETCH_FAILED,
  message: 'Could not load products',
})
