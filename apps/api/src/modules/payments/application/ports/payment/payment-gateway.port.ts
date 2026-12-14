import type { ResultAsync } from 'neverthrow';
import type { PaymentError } from '../../../domain/errors/index.js';
import type {
  ChargePaymentCommand,
  PaymentChargeResult,
} from '../../../domain/types/index.js';

export abstract class PaymentGatewayPort {
  abstract charge(
    command: ChargePaymentCommand,
  ): ResultAsync<PaymentChargeResult, PaymentError>;
}

export const PAYMENT_GATEWAY_PORT = Symbol('PAYMENT_GATEWAY_PORT');
