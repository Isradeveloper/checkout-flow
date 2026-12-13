export const CustomerErrorCode = {
  PERSISTENCE_FAILED: 'CUSTOMER_PERSISTENCE_FAILED',
} as const;

export type CustomerErrorCode =
  (typeof CustomerErrorCode)[keyof typeof CustomerErrorCode];

export type CustomerError = {
  code: CustomerErrorCode;
  message: string;
};

export const customerPersistenceFailed = (): CustomerError => ({
  code: CustomerErrorCode.PERSISTENCE_FAILED,
  message: 'Failed to persist customer',
});
