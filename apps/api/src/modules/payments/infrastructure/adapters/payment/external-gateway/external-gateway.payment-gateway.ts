import { TransactionStatusCode } from '@checkout-flow/catalog';
import { Injectable } from '@nestjs/common';
import { ResultAsync, type ResultAsync as ResultAsyncType } from 'neverthrow';
import { setTimeout as delay } from 'node:timers/promises';

import type { PaymentExternalGatewayCredentials } from '../../../../../../config/payment.config.js';
import { PaymentGatewayPort } from '../../../../application/ports/payment/payment-gateway.port.js';
import type { PaymentError } from '../../../../domain/errors/index.js';
import { mapExternalGatewayRequestErrorToPaymentError } from './external-gateway-api-error.js';
import type {
  ChargePaymentCommand,
  PaymentChargeResult,
} from '../../../../domain/types/index.js';
import {
  createExternalGatewayHttpClient,
  ExternalGatewayRequestError,
  type ExternalGatewayHttpClient,
} from './external-gateway.client.js';
import {
  computeExternalGatewayIntegritySignature,
  toExternalGatewayAmountInCents,
} from './external-gateway-integrity.js';
import {
  isExternalGatewayTerminalStatus,
  mapExternalGatewayStatusToChargeResult,
} from './external-gateway.transaction-status.js';

const EXTERNAL_GATEWAY_POLL_INTERVAL_MS = 1_500;
const EXTERNAL_GATEWAY_POLL_MAX_WAIT_MS = 45_000;

type ExternalGatewayTransaction = {
  id?: string;
  status?: string;
  status_message?: string | null;
};

@Injectable()
export class ExternalGatewayPaymentGateway extends PaymentGatewayPort {
  private readonly http: ExternalGatewayHttpClient;

  constructor(
    private readonly credentials: PaymentExternalGatewayCredentials,
    httpClient?: ExternalGatewayHttpClient,
  ) {
    super();
    this.http = httpClient ?? createExternalGatewayHttpClient(credentials);
  }

  charge(
    command: ChargePaymentCommand,
  ): ResultAsyncType<PaymentChargeResult, PaymentError> {
    return ResultAsync.fromPromise(
      this.chargeAsync(command),
      (cause) => this.mapThrownError(cause),
    );
  }

  private mapThrownError(cause: unknown): PaymentError {
    if (cause instanceof ExternalGatewayRequestError) {
      return mapExternalGatewayRequestErrorToPaymentError(cause);
    }

    if (cause instanceof RangeError) {
      return mapExternalGatewayRequestErrorToPaymentError(new ExternalGatewayRequestError(422));
    }

    return mapExternalGatewayRequestErrorToPaymentError(new ExternalGatewayRequestError(0));
  }

  private async chargeAsync(
    command: ChargePaymentCommand,
  ): Promise<PaymentChargeResult> {
    if (command.currency !== 'COP') {
      throw new RangeError('Only COP currency is supported for ExternalGateway charges');
    }

    const amountInCents = toExternalGatewayAmountInCents(command.amount);
    const signature = computeExternalGatewayIntegritySignature({
      reference: command.reference,
      amountInCents,
      currency: command.currency,
      integritySecret: this.credentials.integritySecret,
    });

    let created: { data?: ExternalGatewayTransaction };
    try {
      created = await this.http.post<ExternalGatewayTransaction>('/transactions', {
        acceptance_token: command.acceptanceToken,
        accept_personal_auth: command.acceptPersonalAuth,
        amount_in_cents: amountInCents,
        currency: command.currency,
        signature,
        customer_email: command.customerEmail,
        reference: command.reference,
        payment_method: {
          type: 'CARD',
          token: command.cardToken,
          installments: command.installments,
        },
      });
    } catch (cause) {
      if (cause instanceof ExternalGatewayRequestError && cause.status === 422) {
        const existingProviderRef = command.existingProviderRef?.trim();
        if (existingProviderRef) {
          return this.pollUntilTerminal(existingProviderRef);
        }
      }
      throw cause;
    }

    const transaction = created.data;
    const providerRef = transaction?.id?.trim();
    if (!providerRef) {
      throw new Error('ExternalGateway transaction id missing from create response');
    }

    const initialStatus = transaction?.status?.trim() ?? '';
    if (isExternalGatewayTerminalStatus(initialStatus)) {
      return this.toChargeResult(
        providerRef,
        initialStatus,
        transaction?.status_message,
      );
    }

    return this.pollUntilTerminal(providerRef);
  }

  private async pollUntilTerminal(
    providerRef: string,
  ): Promise<PaymentChargeResult> {
    const deadline = Date.now() + EXTERNAL_GATEWAY_POLL_MAX_WAIT_MS;

    while (Date.now() < deadline) {
      await delay(EXTERNAL_GATEWAY_POLL_INTERVAL_MS);

      const polled = await this.http.get<ExternalGatewayTransaction>(
        `/transactions/${encodeURIComponent(providerRef)}`,
      );

      const status = polled.data?.status?.trim() ?? '';
      if (isExternalGatewayTerminalStatus(status)) {
        return this.toChargeResult(
          providerRef,
          status,
          polled.data?.status_message,
        );
      }
    }

    return {
      status: TransactionStatusCode.ERROR,
      providerRef,
      message: 'Payment confirmation timed out while waiting for ExternalGateway',
    };
  }

  private toChargeResult(
    providerRef: string,
    externalGatewayStatus: string,
    statusMessage?: string | null,
  ): PaymentChargeResult {
    const mapped = mapExternalGatewayStatusToChargeResult(externalGatewayStatus);
    const status =
      mapped ??
      (() => {
        throw new Error(`Unexpected ExternalGateway terminal status: ${externalGatewayStatus}`);
      })();

    const message =
      statusMessage?.trim() ||
      (status === TransactionStatusCode.APPROVED
        ? 'Payment approved'
        : status === TransactionStatusCode.DECLINED
          ? 'Payment declined'
          : 'Payment error');

    return {
      status,
      providerRef,
      message,
    };
  }
}

/** @internal Exported for unit tests with injected HTTP client. */
export function createExternalGatewayPaymentGateway(
  credentials: PaymentExternalGatewayCredentials,
  httpClient: ExternalGatewayHttpClient,
): ExternalGatewayPaymentGateway {
  return new ExternalGatewayPaymentGateway(credentials, httpClient);
}