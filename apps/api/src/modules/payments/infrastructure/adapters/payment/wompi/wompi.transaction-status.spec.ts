import { TransactionStatusCode } from '@checkout-flow/catalog';
import { describe, expect, it } from 'vitest';
import {
  isWompiTerminalStatus,
  mapWompiStatusToChargeResult,
} from './wompi.transaction-status.js';

describe('isWompiTerminalStatus', () => {
  it.each(['APPROVED', 'DECLINED', 'ERROR', 'VOIDED'])('true for %s', (status) => {
    expect(isWompiTerminalStatus(status)).toBe(true);
  });

  it.each(['PENDING', 'PROCESSING', '', 'UNKNOWN'])('false for %s', (status) => {
    expect(isWompiTerminalStatus(status)).toBe(false);
  });
});

describe('mapWompiStatusToChargeResult', () => {
  it('maps approved/declined/error directly', () => {
    expect(mapWompiStatusToChargeResult('APPROVED')).toBe(TransactionStatusCode.APPROVED);
    expect(mapWompiStatusToChargeResult('DECLINED')).toBe(TransactionStatusCode.DECLINED);
    expect(mapWompiStatusToChargeResult('ERROR')).toBe(TransactionStatusCode.ERROR);
  });

  it('maps VOIDED to DECLINED', () => {
    expect(mapWompiStatusToChargeResult('VOIDED')).toBe(TransactionStatusCode.DECLINED);
  });

  it('returns null for non-terminal/unknown', () => {
    expect(mapWompiStatusToChargeResult('PENDING')).toBeNull();
    expect(mapWompiStatusToChargeResult('')).toBeNull();
  });
});
