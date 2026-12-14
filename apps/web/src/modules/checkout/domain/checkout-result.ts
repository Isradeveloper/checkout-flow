import { TransactionStatusCode } from '@checkout-flow/catalog'

export type CheckoutResultStatus = Extract<
  TransactionStatusCode,
  'APPROVED' | 'DECLINED' | 'ERROR'
>

export const CHECKOUT_RESULT_STATUSES = [
  TransactionStatusCode.APPROVED,
  TransactionStatusCode.DECLINED,
  TransactionStatusCode.ERROR,
] as const satisfies readonly CheckoutResultStatus[]

export type CheckoutResult = {
  status: CheckoutResultStatus
  transactionNumber: string
  orderNumber: string | null
  message: string
}

export function isCheckoutResultStatus(
  value: string,
): value is CheckoutResultStatus {
  return (CHECKOUT_RESULT_STATUSES as readonly string[]).includes(value)
}

export function messageForPaymentStatus(status: CheckoutResultStatus): string {
  if (status === TransactionStatusCode.APPROVED) return 'Payment approved'
  if (status === TransactionStatusCode.DECLINED) return 'Payment declined'
  return 'Payment could not be completed'
}
