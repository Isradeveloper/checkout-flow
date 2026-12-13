export const OrderStatusCode = {
  PENDING: 'PENDING',
  PAID: 'PAID',
  CANCELLED: 'CANCELLED',
  FAILED: 'FAILED',
} as const;

export type OrderStatusCode =
  (typeof OrderStatusCode)[keyof typeof OrderStatusCode];

export const ORDER_STATUSES = [
  {
    code: OrderStatusCode.PENDING,
    name: 'Pending',
    badgeColor: 'bg-amber-500',
  },
  {
    code: OrderStatusCode.PAID,
    name: 'Paid',
    badgeColor: 'bg-green-500',
  },
  {
    code: OrderStatusCode.CANCELLED,
    name: 'Cancelled',
    badgeColor: 'bg-gray-500',
  },
  {
    code: OrderStatusCode.FAILED,
    name: 'Failed',
    badgeColor: 'bg-red-500',
  },
] as const;
