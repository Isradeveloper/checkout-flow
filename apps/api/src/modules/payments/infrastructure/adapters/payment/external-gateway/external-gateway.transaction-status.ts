import { TransactionStatusCode } from '@checkout-flow/catalog';
import type { PaymentChargeStatus } from '../../../../domain/types/index.js';

const EXTERNAL_GATEWAY_TERMINAL_STATUSES = new Set<string>([
  TransactionStatusCode.APPROVED,
  TransactionStatusCode.DECLINED,
  TransactionStatusCode.ERROR,
  TransactionStatusCode.VOIDED,
]);

export function isExternalGatewayTerminalStatus(status: string): boolean {
  return EXTERNAL_GATEWAY_TERMINAL_STATUSES.has(status);
}

export function mapExternalGatewayStatusToChargeResult(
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