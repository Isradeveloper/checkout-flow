export const CARD_INSTALLMENT_OPTIONS = [
  1, 2, 3, 6, 12, 18, 24, 36,
] as const;

export type CardInstallmentOption = (typeof CARD_INSTALLMENT_OPTIONS)[number];

export const DEFAULT_CARD_INSTALLMENTS: CardInstallmentOption = 1;

export function isCardInstallmentOption(
  value: number,
): value is CardInstallmentOption {
  return (CARD_INSTALLMENT_OPTIONS as readonly number[]).includes(value);
}
