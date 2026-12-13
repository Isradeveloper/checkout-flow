import {
  STUB_APPROVED_CARD,
  STUB_DECLINED_CARD,
  TransactionStatusCode,
} from '@checkout-flow/catalog';
import { onlyDigits } from '@checkout-flow/validation';
import { Injectable } from '@nestjs/common';
import { okAsync, type ResultAsync } from 'neverthrow';
import { randomUUID } from 'node:crypto';
import { PaymentGatewayPort } from '../../../application/ports/payment/payment-gateway.port.js';
import type { PaymentError } from '../../../domain/errors/index.js';
import type {
  ChargePaymentCommand,
  PaymentChargeResult,
} from '../../../domain/types/index.js';

@Injectable()
export class StubPaymentGateway extends PaymentGatewayPort {
  charge(
    command: ChargePaymentCommand,
  ): ResultAsync<PaymentChargeResult, PaymentError> {
    const pan = onlyDigits(command.card.number);
    const providerRef = `stub_${randomUUID()}`;

    if (pan === STUB_APPROVED_CARD) {
      return okAsync({
        status: TransactionStatusCode.APPROVED,
        providerRef,
        message: 'Payment approved (stub)',
      });
    }

    if (pan === STUB_DECLINED_CARD) {
      return okAsync({
        status: TransactionStatusCode.DECLINED,
        providerRef,
        message: 'Payment declined (stub)',
      });
    }

    return okAsync({
      status: TransactionStatusCode.DECLINED,
      providerRef,
      message: 'Payment declined (stub: unknown test card)',
    });
  }
}
