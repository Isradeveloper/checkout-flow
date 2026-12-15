export const OrderItemIssueCode = {
  PRODUCT_NOT_FOUND: 'PRODUCT_NOT_FOUND',
  PRICE_MISMATCH: 'PRICE_MISMATCH',
  INSUFFICIENT_STOCK: 'INSUFFICIENT_STOCK',
} as const;

export type OrderItemIssueCode =
  (typeof OrderItemIssueCode)[keyof typeof OrderItemIssueCode];

export type OrderItemIssue = {
  code: OrderItemIssueCode;
  productUid: string;
  productName: string | null;
  message: string;
  expectedUnitPrice?: number;
  currentUnitPrice?: number;
  requestedQuantity?: number;
  availableStock?: number;
};

export const OrderErrorCode = {
  ITEMS_INVALID: 'ORDER_ITEMS_INVALID',
  IDEMPOTENCY_KEY_REUSED: 'ORDER_IDEMPOTENCY_KEY_REUSED',
  PERSISTENCE_FAILED: 'ORDER_PERSISTENCE_FAILED',
  ORDER_STATUS_NOT_FOUND: 'ORDER_STATUS_NOT_FOUND',
  TRANSACTION_STATUS_NOT_FOUND: 'TRANSACTION_STATUS_NOT_FOUND',
  TRANSACTION_TYPE_NOT_FOUND: 'TRANSACTION_TYPE_NOT_FOUND',
  PAYMENT_PROVIDER_NOT_FOUND: 'PAYMENT_PROVIDER_NOT_FOUND',
  TRANSACTION_NOT_FOUND: 'TRANSACTION_NOT_FOUND',
  TRANSACTION_NOT_PAYABLE: 'TRANSACTION_NOT_PAYABLE',
  ORDER_NOT_FOUND: 'ORDER_NOT_FOUND',
  INVALID_PAGINATION: 'ORDER_INVALID_PAGINATION',
} as const;

export type OrderErrorCode =
  (typeof OrderErrorCode)[keyof typeof OrderErrorCode];

export type OrderError =
  | {
      code: typeof OrderErrorCode.ITEMS_INVALID;
      message: string;
      issues: OrderItemIssue[];
    }
  | {
      code: typeof OrderErrorCode.IDEMPOTENCY_KEY_REUSED;
      message: string;
    }
  | {
      code: typeof OrderErrorCode.PERSISTENCE_FAILED;
      message: string;
    }
  | {
      code: typeof OrderErrorCode.ORDER_STATUS_NOT_FOUND;
      message: string;
    }
  | {
      code: typeof OrderErrorCode.TRANSACTION_STATUS_NOT_FOUND;
      message: string;
    }
  | {
      code: typeof OrderErrorCode.TRANSACTION_TYPE_NOT_FOUND;
      message: string;
    }
  | {
      code: typeof OrderErrorCode.PAYMENT_PROVIDER_NOT_FOUND;
      message: string;
    }
  | {
      code: typeof OrderErrorCode.TRANSACTION_NOT_FOUND;
      message: string;
    }
  | {
      code: typeof OrderErrorCode.TRANSACTION_NOT_PAYABLE;
      message: string;
    }
  | {
      code: typeof OrderErrorCode.ORDER_NOT_FOUND;
      message: string;
    }
  | {
      code: typeof OrderErrorCode.INVALID_PAGINATION;
      message: string;
    };

export const orderItemsInvalid = (issues: OrderItemIssue[]): OrderError => ({
  code: OrderErrorCode.ITEMS_INVALID,
  message: 'Cart is out of date',
  issues,
});

export const idempotencyKeyReused = (): OrderError => ({
  code: OrderErrorCode.IDEMPOTENCY_KEY_REUSED,
  message: 'Idempotency-Key was already used with a different request',
});

export const orderPersistenceFailed = (): OrderError => ({
  code: OrderErrorCode.PERSISTENCE_FAILED,
  message: 'Failed to persist order',
});

export const orderStatusNotFound = (): OrderError => ({
  code: OrderErrorCode.ORDER_STATUS_NOT_FOUND,
  message: 'Required order status was not found',
});

export const transactionStatusNotFound = (): OrderError => ({
  code: OrderErrorCode.TRANSACTION_STATUS_NOT_FOUND,
  message: 'Required transaction status was not found',
});

export const transactionTypeNotFound = (): OrderError => ({
  code: OrderErrorCode.TRANSACTION_TYPE_NOT_FOUND,
  message: 'Required transaction type was not found',
});

export const paymentProviderNotFound = (): OrderError => ({
  code: OrderErrorCode.PAYMENT_PROVIDER_NOT_FOUND,
  message: 'Required payment provider was not found',
});

export const transactionNotFound = (): OrderError => ({
  code: OrderErrorCode.TRANSACTION_NOT_FOUND,
  message: 'Transaction was not found',
});

export const transactionNotPayable = (): OrderError => ({
  code: OrderErrorCode.TRANSACTION_NOT_PAYABLE,
  message: 'Transaction cannot be paid in its current status',
});

export const orderNotFound = (): OrderError => ({
  code: OrderErrorCode.ORDER_NOT_FOUND,
  message: 'Order not found',
});

export const invalidOrderPagination = (): OrderError => ({
  code: OrderErrorCode.INVALID_PAGINATION,
  message: 'Invalid pagination parameters',
});

export const productNotFoundIssue = (params: {
  productUid: string;
  productName?: string | null;
}): OrderItemIssue => {
  const productName = params.productName?.trim() || null;
  const label = productName ?? params.productUid;

  return {
    code: OrderItemIssueCode.PRODUCT_NOT_FOUND,
    productUid: params.productUid,
    productName,
    message: `Product ${label} is no longer available`,
  };
};

export const priceMismatchIssue = (params: {
  productUid: string;
  productName: string;
  expectedUnitPrice: number;
  currentUnitPrice: number;
}): OrderItemIssue => ({
  code: OrderItemIssueCode.PRICE_MISMATCH,
  productUid: params.productUid,
  productName: params.productName,
  message: `The price of ${params.productName} changed from ${params.expectedUnitPrice} to ${params.currentUnitPrice}`,
  expectedUnitPrice: params.expectedUnitPrice,
  currentUnitPrice: params.currentUnitPrice,
});

export const insufficientStockIssue = (params: {
  productUid: string;
  productName: string;
  requestedQuantity: number;
  availableStock: number;
}): OrderItemIssue => ({
  code: OrderItemIssueCode.INSUFFICIENT_STOCK,
  productUid: params.productUid,
  productName: params.productName,
  message:
    params.availableStock === 0
      ? `${params.productName} is out of stock`
      : `Only ${params.availableStock} units of ${params.productName} are left`,
  requestedQuantity: params.requestedQuantity,
  availableStock: params.availableStock,
});
