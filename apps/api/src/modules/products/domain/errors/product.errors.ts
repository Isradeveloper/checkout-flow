export const ProductErrorCode = {
  NOT_FOUND: 'PRODUCT_NOT_FOUND',
  ALREADY_EXISTS: 'PRODUCT_ALREADY_EXISTS',
} as const;

export type ProductErrorCode =
  (typeof ProductErrorCode)[keyof typeof ProductErrorCode];

export type ProductError = {
  code: ProductErrorCode;
  message: string;
};

export const productNotFound = (): ProductError => ({
  code: ProductErrorCode.NOT_FOUND,
  message: 'Product not found',
});

export const productAlreadyExists = (): ProductError => ({
  code: ProductErrorCode.ALREADY_EXISTS,
  message: 'Product already exists',
});
