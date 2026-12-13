export const CHECKOUT_BASE_FEE = 5_000;
export const CHECKOUT_DELIVERY_FEE = 8_000;

export const ORDER_BASE_FEE = CHECKOUT_BASE_FEE;
export const ORDER_DELIVERY_FEE = CHECKOUT_DELIVERY_FEE;

export type CheckoutFees = {
  baseFee: number;
  deliveryFee: number;
};

export type CheckoutTotals = CheckoutFees & {
  subtotal: number;
  total: number;
};

export type OrderFees = CheckoutFees;
export type OrderTotals = CheckoutTotals;

const DEFAULT_FEES: CheckoutFees = {
  baseFee: CHECKOUT_BASE_FEE,
  deliveryFee: CHECKOUT_DELIVERY_FEE,
};

export function calculateCheckoutTotals(
  subtotal: number,
  fees: CheckoutFees = DEFAULT_FEES,
): CheckoutTotals {
  const safeSubtotal = Number.isFinite(subtotal) ? Math.max(0, subtotal) : 0;

  return {
    subtotal: safeSubtotal,
    baseFee: fees.baseFee,
    deliveryFee: fees.deliveryFee,
    total: safeSubtotal + fees.baseFee + fees.deliveryFee,
  };
}

export const calculateOrderTotals = calculateCheckoutTotals;
