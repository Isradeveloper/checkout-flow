import { TransactionStatusCode } from '@checkout-flow/catalog';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PaymentErrorCode } from '../../../../domain/errors/index.js';
import { ExternalGatewayRequestError, type ExternalGatewayHttpClient } from './external-gateway.client.js';
import { createExternalGatewayPaymentGateway } from './external-gateway.payment-gateway.js';

const EXTERNAL_GATEWAY_POLL_MAX_WAIT_MS = 45_000;

const credentials = {
  privateKey: 'prv_test_key',
  integritySecret: 'test_integrity',
  eventsSecret: null,
  baseUrl: 'https://sandbox.test/v1',
};

const baseCommand = {
  reference: 'tx-ref-uid',
  amount: 113_000,
  currency: 'COP',
  cardToken: 'tok_test_abc',
  installments: 1,
  acceptanceToken: 'acceptance-token',
  acceptPersonalAuth: 'personal-auth-token',
  customerEmail: 'ana@example.com',
} as const;

describe('ExternalGatewayPaymentGateway', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('creates a transaction and returns APPROVED after polling', async () => {
    const http: ExternalGatewayHttpClient = {
      post: vi.fn().mockResolvedValue({
        data: { id: '01-1531231271-19365', status: 'PENDING' },
      }),
      get: vi.fn().mockResolvedValue({
        data: {
          id: '01-1531231271-19365',
          status: 'APPROVED',
          status_message: 'Aprobada',
          payment_method: { type: 'CARD', extra: { last_four: '4242' }, installments: 1 },
        },
      }),
    };

    const gateway = createExternalGatewayPaymentGateway(credentials, http);
    const resultPromise = gateway.charge(baseCommand);

    await vi.advanceTimersByTimeAsync(1_500);

    const result = await resultPromise;

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value).toEqual({
        status: TransactionStatusCode.APPROVED,
        providerRef: '01-1531231271-19365',
        message: 'Aprobada',
        cardLast4: '4242',
        cardExpMonth: null,
        cardExpYear: null,
      });
    }

    expect(http.post).toHaveBeenCalledWith(
      '/transactions',
      expect.objectContaining({
        reference: baseCommand.reference,
        amount_in_cents: 11_300_000,
        currency: 'COP',
        payment_method: {
          type: 'CARD',
          token: baseCommand.cardToken,
          installments: 1,
        },
      }),
    );
  });

  it('returns DECLINED when create response is already terminal', async () => {
    const http: ExternalGatewayHttpClient = {
      post: vi.fn().mockResolvedValue({
        data: {
          id: 'declined-id',
          status: 'DECLINED',
          status_message: 'Fondos insuficientes',
        },
      }),
      get: vi.fn(),
    };

    const gateway = createExternalGatewayPaymentGateway(credentials, http);
    const result = await gateway.charge(baseCommand);

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.status).toBe(TransactionStatusCode.DECLINED);
      expect(result.value.message).toBe('Fondos insuficientes');
    }
    expect(http.get).not.toHaveBeenCalled();
  });

  it('maps VOIDED to DECLINED', async () => {
    const http: ExternalGatewayHttpClient = {
      post: vi.fn().mockResolvedValue({
        data: { id: 'void-id', status: 'VOIDED' },
      }),
      get: vi.fn(),
    };

    const gateway = createExternalGatewayPaymentGateway(credentials, http);
    const result = await gateway.charge(baseCommand);

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.status).toBe(TransactionStatusCode.DECLINED);
    }
  });

  it('returns ERROR after poll timeout while still PENDING', async () => {
    const http: ExternalGatewayHttpClient = {
      post: vi.fn().mockResolvedValue({
        data: { id: 'pending-id', status: 'PENDING' },
      }),
      get: vi.fn().mockResolvedValue({
        data: { id: 'pending-id', status: 'PENDING' },
      }),
    };

    const gateway = createExternalGatewayPaymentGateway(credentials, http);
    const resultPromise = gateway.charge(baseCommand);

    await vi.advanceTimersByTimeAsync(EXTERNAL_GATEWAY_POLL_MAX_WAIT_MS + 5_000);

    const result = await resultPromise;

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.status).toBe(TransactionStatusCode.ERROR);
      expect(result.value.providerRef).toBe('pending-id');
    }
  });

  it('maps HTTP 422 to INPUT_VALIDATION_FAILED with a generic message', async () => {
    const http: ExternalGatewayHttpClient = {
      post: () => Promise.reject(new ExternalGatewayRequestError(422)),
      get: vi.fn(),
    };

    const gateway = createExternalGatewayPaymentGateway(credentials, http);
    const result = await gateway.charge(baseCommand);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.code).toBe(PaymentErrorCode.INPUT_VALIDATION_FAILED);
    }
  });

  it('maps duplicate reference HTTP 422 to INPUT_VALIDATION_FAILED when reconciliation is not possible', async () => {
    const http: ExternalGatewayHttpClient = {
      post: () => Promise.reject(new ExternalGatewayRequestError(422)),
      get: vi.fn(),
    };

    const gateway = createExternalGatewayPaymentGateway(credentials, http);
    const result = await gateway.charge(baseCommand);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.code).toBe(PaymentErrorCode.INPUT_VALIDATION_FAILED);
    }
    expect(http.get).not.toHaveBeenCalled();
  });

  it('polls an existing provider ref when ExternalGateway rejects a duplicate reference', async () => {
    const http: ExternalGatewayHttpClient = {
      post: () => Promise.reject(new ExternalGatewayRequestError(422)),
      get: vi.fn().mockResolvedValue({
        data: {
          id: 'existing-id',
          status: 'APPROVED',
          status_message: 'Recovered',
        },
      }),
    };

    const gateway = createExternalGatewayPaymentGateway(credentials, http);
    const resultPromise = gateway.charge({
      ...baseCommand,
      existingProviderRef: 'existing-id',
    });

    await vi.advanceTimersByTimeAsync(1_500);

    const result = await resultPromise;

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.status).toBe(TransactionStatusCode.APPROVED);
      expect(result.value.providerRef).toBe('existing-id');
      expect(result.value.message).toBe('Recovered');
    }
    expect(http.get).toHaveBeenCalledWith('/transactions/existing-id');
  });

  it('rejects non-COP currency as validation error', async () => {
    const http: ExternalGatewayHttpClient = { post: vi.fn(), get: vi.fn() };
    const gateway = createExternalGatewayPaymentGateway(credentials, http);

    const result = await gateway.charge({ ...baseCommand, currency: 'USD' });

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.code).toBe(PaymentErrorCode.INPUT_VALIDATION_FAILED);
    }
    expect(http.post).not.toHaveBeenCalled();
  });

  it('rejects negative amounts as validation error', async () => {
    const http: ExternalGatewayHttpClient = { post: vi.fn(), get: vi.fn() };
    const gateway = createExternalGatewayPaymentGateway(credentials, http);

    const result = await gateway.charge({ ...baseCommand, amount: -5 });

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.code).toBe(PaymentErrorCode.INPUT_VALIDATION_FAILED);
    }
  });

  it('maps unexpected thrown errors to generic gateway failure', async () => {
    const http: ExternalGatewayHttpClient = {
      post: () => Promise.reject(new Error('socket boom')),
      get: vi.fn(),
    };
    const gateway = createExternalGatewayPaymentGateway(credentials, http);

    const result = await gateway.charge(baseCommand);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.code).toBe(PaymentErrorCode.PAYMENT_GATEWAY_FAILED);
    }
  });

  it('fails generically when create response has no transaction id', async () => {
    const http: ExternalGatewayHttpClient = {
      post: vi.fn().mockResolvedValue({ data: { status: 'PENDING' } }),
      get: vi.fn(),
    };
    const gateway = createExternalGatewayPaymentGateway(credentials, http);

    const result = await gateway.charge(baseCommand);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.code).toBe(PaymentErrorCode.PAYMENT_GATEWAY_FAILED);
    }
  });

  it('does not reconcile when existingProviderRef is blank', async () => {
    const http: ExternalGatewayHttpClient = {
      post: () => Promise.reject(new ExternalGatewayRequestError(422)),
      get: vi.fn(),
    };
    const gateway = createExternalGatewayPaymentGateway(credentials, http);

    const result = await gateway.charge({
      ...baseCommand,
      existingProviderRef: '   ',
    });

    expect(result.isErr()).toBe(true);
    expect(http.get).not.toHaveBeenCalled();
  });

  it('uses default messages when status_message is missing', async () => {
    const http: ExternalGatewayHttpClient = {
      post: vi.fn().mockResolvedValue({
        data: { id: 'ok-id', status: 'APPROVED' },
      }),
      get: vi.fn(),
    };
    const gateway = createExternalGatewayPaymentGateway(credentials, http);

    const result = await gateway.charge(baseCommand);

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.message).toBe('Payment approved');
    }
  });

  it('maps payment_method metadata on terminal create response', async () => {
    const http: ExternalGatewayHttpClient = {
      post: vi.fn().mockResolvedValue({
        data: {
          id: 'ok-id',
          status: 'APPROVED',
          payment_method: { type: 'CARD', extra: { last_four: '1234', exp_month: 9, exp_year: 2031 } },
        },
      }),
      get: vi.fn(),
    };
    const gateway = createExternalGatewayPaymentGateway(credentials, http);

    const result = await gateway.charge(baseCommand);

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.cardLast4).toBe('1234');
      expect(result.value.cardExpMonth).toBe(9);
      expect(result.value.cardExpYear).toBe(2031);
    }
    expect(http.get).not.toHaveBeenCalled();
  });

  it('normalizes invalid payment_method metadata to nulls', async () => {
    const http: ExternalGatewayHttpClient = {
      post: vi.fn().mockResolvedValue({
        data: {
          id: 'ok-id',
          status: 'DECLINED',
          payment_method: { type: 'CARD', extra: { last_four: '12ab', exp_month: 'x', exp_year: '' } },
        },
      }),
      get: vi.fn(),
    };
    const gateway = createExternalGatewayPaymentGateway(credentials, http);

    const result = await gateway.charge(baseCommand);

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.cardLast4).toBeNull();
      expect(result.value.cardExpMonth).toBeNull();
      expect(result.value.cardExpYear).toBeNull();
    }
  });

  it('uses default declined message when terminal DECLINED has no message', async () => {
    const http: ExternalGatewayHttpClient = {
      post: vi.fn().mockResolvedValue({
        data: { id: 'no-id', status: 'DECLINED', status_message: '   ' },
      }),
      get: vi.fn(),
    };
    const gateway = createExternalGatewayPaymentGateway(credentials, http);

    const result = await gateway.charge(baseCommand);

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.message).toBe('Payment declined');
    }
  });
});