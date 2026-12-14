export const ProductErrorCode = {
  NOT_FOUND: 'PRODUCT_NOT_FOUND',
  ALREADY_EXISTS: 'PRODUCT_ALREADY_EXISTS',
  INVALID_PAGINATION: 'PRODUCT_INVALID_PAGINATION',
} as const;

export type ProductErrorCode =
  (typeof ProductErrorCode)[keyof typeof ProductErrorCode];

export type ProductError =
  | {
      code: typeof ProductErrorCode.NOT_FOUND;
      message: string;
    }
  | {
      code: typeof ProductErrorCode.ALREADY_EXISTS;
      message: string;
    }
  | {
      code: typeof ProductErrorCode.INVALID_PAGINATION;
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

export const invalidPagination = (): ProductError => ({
  code: ProductErrorCode.INVALID_PAGINATION,
  message: 'Invalid pagination parameters',
});
