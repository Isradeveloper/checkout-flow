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
import { mapChargeToFinalize, parsePayCard } from '../helpers/index.js';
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

        const { order, transaction } = claim.payable;

        const parsedCard = parsePayCard(command.card);
        if (parsedCard.isErr()) {
          return this.orderRepository
            .releasePaymentAttempt(transaction.id)
            .andThen(() => errAsync(parsedCard.error));
        }

        const {
          chargeCard,
          installments,
          cardLast4,
          cardExpMonth,
          cardExpYear,
        } = parsedCard.value;

        return this.paymentGateway
          .charge({
            reference: transaction.uid,
            amount: transaction.amount,
            currency: transaction.currency,
            card: chargeCard,
          })
          .orElse((gatewayError) =>
            this.orderRepository
              .releasePaymentAttempt(transaction.id)
              .andThen(() => errAsync(gatewayError)),
          )
          .andThen((charge) =>
            this.orderRepository.finalizePayment(
              mapChargeToFinalize({
                transactionId: transaction.id,
                orderId: order.id,
                charge,
                delivery: command.delivery,
                card: {
                  installments,
                  cardLast4,
                  cardExpMonth,
                  cardExpYear,
                },
              }),
            ),
          );
      });
  }
}
