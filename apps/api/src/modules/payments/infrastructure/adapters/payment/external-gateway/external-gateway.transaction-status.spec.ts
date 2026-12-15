import { TransactionStatusCode } from '@checkout-flow/catalog';
import { describe, expect, it } from 'vitest';
import {
  isExternalGatewayTerminalStatus,
  mapExternalGatewayStatusToChargeResult,
} from './external-gateway.transaction-status.js';

describe('isExternalGatewayTerminalStatus', () => {
  it.each(['APPROVED', 'DECLINED', 'ERROR', 'VOIDED'])('true for %s', (status) => {
    expect(isExternalGatewayTerminalStatus(status)).toBe(true);
  });

  it.each(['PENDING', 'PROCESSING', '', 'UNKNOWN'])('false for %s', (status) => {
    expect(isExternalGatewayTerminalStatus(status)).toBe(false);
  });
});

describe('mapExternalGatewayStatusToChargeResult', () => {
  it('maps approved/declined/error directly', () => {
    expect(mapExternalGatewayStatusToChargeResult('APPROVED')).toBe(TransactionStatusCode.APPROVED);
    expect(mapExternalGatewayStatusToChargeResult('DECLINED')).toBe(TransactionStatusCode.DECLINED);
    expect(mapExternalGatewayStatusToChargeResult('ERROR')).toBe(TransactionStatusCode.ERROR);
  });

  it('maps VOIDED to DECLINED', () => {
    expect(mapExternalGatewayStatusToChargeResult('VOIDED')).toBe(TransactionStatusCode.DECLINED);
  });

  it('returns null for non-terminal/unknown', () => {
    expect(mapExternalGatewayStatusToChargeResult('PENDING')).toBeNull();
    expect(mapExternalGatewayStatusToChargeResult('')).toBeNull();
  });
});
