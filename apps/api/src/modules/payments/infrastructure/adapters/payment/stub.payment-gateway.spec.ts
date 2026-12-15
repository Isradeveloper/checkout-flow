import {
  STUB_APPROVED_CARD_TOKEN,
  STUB_DECLINED_CARD_TOKEN,
  TransactionStatusCode,
} from '@checkout-flow/catalog';
import { describe, expect, it } from 'vitest';
import { StubPaymentGateway } from './stub.payment-gateway.js';

const baseCommand = {
  reference: 'tx-uid',
  amount: 100_000,
  currency: 'COP',
  cardToken: STUB_APPROVED_CARD_TOKEN,
  installments: 1,
  acceptanceToken: 'acceptance-token',
  acceptPersonalAuth: 'personal-auth-token',
  customerEmail: 'ana@example.com',
};

describe('StubPaymentGateway', () => {
  const gateway = new StubPaymentGateway();

  it('approves the stub approved token', async () => {
    const result = await gateway.charge(baseCommand);

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.status).toBe(
        TransactionStatusCode.APPROVED,
      );
      expect(result.value.providerRef).toMatch(/^stub_/);
      expect(result.value.cardLast4).toBe('4242');
      expect(result.value.cardExpMonth).toBe(12);
      expect(result.value.cardExpYear).toBe(2030);
    }
  });

  it('declines the stub declined token', async () => {
    const result = await gateway.charge({
      ...baseCommand,
      cardToken: STUB_DECLINED_CARD_TOKEN,
    });

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.status).toBe(
        TransactionStatusCode.DECLINED,
      );
    }
  });

  it('declines unknown tokens', async () => {
    const result = await gateway.charge({
      ...baseCommand,
      cardToken: 'tok_unknown',
    });

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.status).toBe(
        TransactionStatusCode.DECLINED,
      );
    }
  });
});
