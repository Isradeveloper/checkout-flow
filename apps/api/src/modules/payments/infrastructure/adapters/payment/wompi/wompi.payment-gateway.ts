import { TransactionStatusCode } from '@checkout-flow/catalog';
import { Injectable } from '@nestjs/common';
import { ResultAsync, type ResultAsync as ResultAsyncType } from 'neverthrow';
import { setTimeout as delay } from 'node:timers/promises';

import type { PaymentWompiCredentials } from '../../../../../../config/payment.config.js';
import { PaymentGatewayPort } from '../../../../application/ports/payment/payment-gateway.port.js';
import type { PaymentError } from '../../../../domain/errors/index.js';
import { mapWompiRequestErrorToPaymentError } from './wompi-api-error.js';
import type {
  ChargePaymentCommand,
  PaymentChargeResult,
} from '../../../../domain/types/index.js';
import {
  createWompiHttpClient,
  WompiRequestError,
  type WompiHttpClient,
} from './wompi.client.js';
import {
  computeWompiIntegritySignature,
  toWompiAmountInCents,
} from './wompi-integrity.js';
import {
  isWompiTerminalStatus,
  mapWompiStatusToChargeResult,
} from './wompi.transaction-status.js';

const WOMPI_POLL_INTERVAL_MS = 1_500;
const WOMPI_POLL_MAX_WAIT_MS = 45_000;

type WompiTransaction = {
  id?: string;
  status?: string;
  status_message?: string | null;
};

@Injectable()
export class WompiPaymentGateway extends PaymentGatewayPort {
  private readonly http: WompiHttpClient;

  constructor(
    private readonly credentials: PaymentWompiCredentials,
    httpClient?: WompiHttpClient,
  ) {
    super();
    this.http = httpClient ?? createWompiHttpClient(credentials);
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
    if (cause instanceof WompiRequestError) {
      return mapWompiRequestErrorToPaymentError(cause);
    }

    if (cause instanceof RangeError) {
      return mapWompiRequestErrorToPaymentError(new WompiRequestError(422));
    }

    return mapWompiRequestErrorToPaymentError(new WompiRequestError(0));
  }

  private async chargeAsync(
    command: ChargePaymentCommand,
  ): Promise<PaymentChargeResult> {
    if (command.currency !== 'COP') {
      throw new RangeError('Only COP currency is supported for Wompi charges');
    }

    const amountInCents = toWompiAmountInCents(command.amount);
    const signature = computeWompiIntegritySignature({
      reference: command.reference,
      amountInCents,
      currency: command.currency,
      integritySecret: this.credentials.integritySecret,
    });

    let created: { data?: WompiTransaction };
    try {
      created = await this.http.post<WompiTransaction>('/transactions', {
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
      if (cause instanceof WompiRequestError && cause.status === 422) {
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
      throw new Error('Wompi transaction id missing from create response');
    }

    const initialStatus = transaction?.status?.trim() ?? '';
    if (isWompiTerminalStatus(initialStatus)) {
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
    const deadline = Date.now() + WOMPI_POLL_MAX_WAIT_MS;

    while (Date.now() < deadline) {
      await delay(WOMPI_POLL_INTERVAL_MS);

      const polled = await this.http.get<WompiTransaction>(
        `/transactions/${encodeURIComponent(providerRef)}`,
      );

      const status = polled.data?.status?.trim() ?? '';
      if (isWompiTerminalStatus(status)) {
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
      message: 'Payment confirmation timed out while waiting for Wompi',
    };
  }

  private toChargeResult(
    providerRef: string,
    wompiStatus: string,
    statusMessage?: string | null,
  ): PaymentChargeResult {
    const mapped = mapWompiStatusToChargeResult(wompiStatus);
    const status =
      mapped ??
      (() => {
        throw new Error(`Unexpected Wompi terminal status: ${wompiStatus}`);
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
export function createWompiPaymentGateway(
  credentials: PaymentWompiCredentials,
  httpClient: WompiHttpClient,
): WompiPaymentGateway {
  return new WompiPaymentGateway(credentials, httpClient);
}