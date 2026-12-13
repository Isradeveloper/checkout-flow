import {
  STUB_APPROVED_CARD,
  STUB_DECLINED_CARD,
  TransactionStatusCode,
} from '@checkout-flow/catalog';
import { describe, expect, it } from 'vitest';
import { StubPaymentGateway } from './stub.payment-gateway.js';

const baseCommand = {
  reference: 'tx-uid',
  amount: 100_000,
  currency: 'COP',
  card: {
    number: STUB_APPROVED_CARD,
    holderName: 'Ana Perez',
    expMonth: 12,
    expYear: 2030,
    cvv: '123',
  },
};

describe('StubPaymentGateway', () => {
  const gateway = new StubPaymentGateway();

  it('approves the stub approved card', async () => {
    const result = await gateway.charge(baseCommand);

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.status).toBe(TransactionStatusCode.APPROVED);
      expect(result.value.providerRef).toMatch(/^stub_/);
    }
  });

  it('declines the stub declined card', async () => {
    const result = await gateway.charge({
      ...baseCommand,
      card: { ...baseCommand.card, number: STUB_DECLINED_CARD },
    });

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.status).toBe(TransactionStatusCode.DECLINED);
    }
  });

  it('declines unknown cards', async () => {
    const result = await gateway.charge({
      ...baseCommand,
      card: { ...baseCommand.card, number: '4111111111111111' },
    });

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.status).toBe(TransactionStatusCode.DECLINED);
    }
  });
});
