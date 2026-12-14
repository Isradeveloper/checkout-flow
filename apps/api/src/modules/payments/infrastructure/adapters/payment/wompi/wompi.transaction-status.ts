import { TransactionStatusCode } from '@checkout-flow/catalog';
import type { PaymentChargeStatus } from '../../../../domain/types/index.js';

const WOMPI_TERMINAL_STATUSES = new Set<string>([
  TransactionStatusCode.APPROVED,
  TransactionStatusCode.DECLINED,
  TransactionStatusCode.ERROR,
  TransactionStatusCode.VOIDED,
]);

export function isWompiTerminalStatus(status: string): boolean {
  return WOMPI_TERMINAL_STATUSES.has(status);
}

export function mapWompiStatusToChargeResult(
  status: string,
): PaymentChargeStatus | null {
  switch (status) {
    case TransactionStatusCode.APPROVED:
      return TransactionStatusCode.APPROVED;
    case TransactionStatusCode.DECLINED:
      return TransactionStatusCode.DECLINED;
    case TransactionStatusCode.VOIDED:
      return TransactionStatusCode.DECLINED;
    case TransactionStatusCode.ERROR:
      return TransactionStatusCode.ERROR;
    default:
      return null;
  }
}