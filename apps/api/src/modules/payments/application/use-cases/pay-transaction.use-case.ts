import { Inject, Injectable } from '@nestjs/common';
import { errAsync, okAsync, type ResultAsync } from 'neverthrow';
import {
  ORDER_REPOSITORY_PORT,
  OrderRepositoryPort,
} from '../../../orders/application/ports/persistence/order.repository.port.js';
import type { OrderError } from '../../../orders/domain/errors/index.js';
import type { PayTransactionResponse } from '../../../orders/domain/responses/index.js';
import type { PaymentError } from '../../domain/errors/index.js';
import type { PayTransactionCommand } from '../commands/index.js';
import {
  mapChargeToFinalize,
  parsePayToken,
} from '../helpers/index.js';
import {
  PAYMENT_CONFIG,
  resolvePaymentProviderCode,
  type PaymentConfig,
} from '../../../../config/payment.config.js';
import {
  PAYMENT_GATEWAY_PORT,
  PaymentGatewayPort,
} from '../ports/payment/payment-gateway.port.js';

export type PayTransactionError = OrderError | PaymentError;

@Injectable()
export class PayTransactionUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY_PORT)
    private readonly orderRepository: OrderRepositoryPort,
    @Inject(PAYMENT_GATEWAY_PORT)
    private readonly paymentGateway: PaymentGatewayPort,
    @Inject(PAYMENT_CONFIG)
    private readonly paymentConfig: PaymentConfig,
  ) {}

  execute(
    command: PayTransactionCommand,
  ): ResultAsync<PayTransactionResponse, PayTransactionError> {
    return this.orderRepository
      .claimPaymentAttempt(command.transactionUid)
      .andThen((claim) => {
        if (claim.outcome === 'replayed') {
          return okAsync(claim.response);
        }

        const { order, payment, transaction } = claim.payable;

        const parsedToken = parsePayToken(command);
        if (parsedToken.isErr()) {
          return this.orderRepository
            .releasePaymentAttempt(transaction.id)
            .andThen(() => errAsync(parsedToken.error));
        }

        const { charge: chargeInput, card } = parsedToken.value;
        const paymentProviderCode = resolvePaymentProviderCode(
          this.paymentConfig.mode,
        );

        return this.paymentGateway
          .charge({
            reference: transaction.uid,
            existingProviderRef: transaction.providerRef,
            amount: payment.amount,
            currency: payment.currency,
            ...chargeInput,
          })
          .orElse((gatewayError) =>
            this.orderRepository
              .releasePaymentAttempt(transaction.id)
              .andThen(() => errAsync(gatewayError)),
          )
          .andThen((charge) =>
            this.orderRepository
              .saveProviderRefWhileProcessing(transaction.id, charge.providerRef)
              .map(() => charge),
          )
          .andThen((charge) =>
            this.orderRepository.finalizePayment(
              mapChargeToFinalize({
                transactionId: transaction.id,
                orderId: order.id,
                paymentProviderCode,
                charge,
                delivery: command.delivery,
                card,
              }),
            ),
          );
      });
  }
}
