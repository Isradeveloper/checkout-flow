export const CartErrorCode = {
  OUT_OF_STOCK: 'CART_OUT_OF_STOCK',
  NO_MORE_STOCK: 'CART_NO_MORE_STOCK',
  INVALID_QUANTITY: 'CART_INVALID_QUANTITY',
  STOCK_UNAVAILABLE: 'CART_STOCK_UNAVAILABLE',
} as const

export type CartErrorCode = (typeof CartErrorCode)[keyof typeof CartErrorCode]

export type CartError = {
  code: CartErrorCode
  message: string
}

export const cartOutOfStock = (): CartError => ({
  code: CartErrorCode.OUT_OF_STOCK,
  message: 'This product is out of stock',
})

export const cartNoMoreStock = (productName: string): CartError => ({
  code: CartErrorCode.NO_MORE_STOCK,
  message: `No more stock available for ${productName}`,
})

export const cartInvalidQuantity = (): CartError => ({
  code: CartErrorCode.INVALID_QUANTITY,
  message: 'Quantity must be at least 1',
})

export const cartStockUnavailable = (): CartError => ({
  code: CartErrorCode.STOCK_UNAVAILABLE,
  message: 'Could not validate stock for this product',
})
