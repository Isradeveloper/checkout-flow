import {
  STUB_APPROVED_CARD_TOKEN,
  STUB_DECLINED_CARD_TOKEN,
  TransactionStatusCode,
} from '@checkout-flow/catalog';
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
    const providerRef = `stub_${randomUUID()}`;

    if (command.cardToken === STUB_APPROVED_CARD_TOKEN) {
      return okAsync({
        status: TransactionStatusCode.APPROVED,
        providerRef,
        message: 'Payment approved (stub)',
        cardLast4: '4242',
        cardExpMonth: 12,
        cardExpYear: 2030,
      });
    }

    if (command.cardToken === STUB_DECLINED_CARD_TOKEN) {
      return okAsync({
        status: TransactionStatusCode.DECLINED,
        providerRef,
        message: 'Payment declined (stub)',
        cardLast4: '4242',
        cardExpMonth: 12,
        cardExpYear: 2030,
      });
    }

    return okAsync({
      status: TransactionStatusCode.DECLINED,
      providerRef,
      message: 'Payment declined (stub: unknown test token)',
      cardLast4: '0002',
      cardExpMonth: 12,
      cardExpYear: 2030,
    });
  }
}
