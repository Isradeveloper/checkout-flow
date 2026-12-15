import { isCardInstallmentOption } from '@checkout-flow/catalog';
import { err, ok, type Result } from 'neverthrow';
import type { FinalizePaymentCardSnapshot } from '../../../orders/application/commands/index.js';
import {
  cardInvalid,
  type PaymentError,
} from '../../domain/errors/index.js';
import type { ChargePaymentCommand } from '../../domain/types/index.js';
import type { PayTransactionCommand } from '../commands/index.js';

const CARD_TOKEN_PATTERN = /^tok_[A-Za-z0-9_]+$/;

type ChargeTokenInput = Pick<
  ChargePaymentCommand,
  | 'cardToken'
  | 'installments'
  | 'acceptanceToken'
  | 'acceptPersonalAuth'
  | 'customerEmail'
>;

export type ParsedPayToken = {
  charge: ChargeTokenInput;
  card: FinalizePaymentCardSnapshot;
};

export const parsePayToken = (
  command: PayTransactionCommand,
): Result<ParsedPayToken, PaymentError> => {
  if (!CARD_TOKEN_PATTERN.test(command.cardToken)) {
    return err(cardInvalid('Card token is invalid'));
  }

  if (!isCardInstallmentOption(command.installments)) {
    return err(cardInvalid('Card installments are invalid'));
  }

  const acceptanceToken = command.acceptanceToken.trim();
  if (!acceptanceToken) {
    return err(cardInvalid('Acceptance token is required'));
  }

  const acceptPersonalAuth = command.acceptPersonalAuth.trim();
  if (!acceptPersonalAuth) {
    return err(
      cardInvalid('Personal data authorization token is required'),
    );
  }

  return ok({
    charge: {
      cardToken: command.cardToken,
      installments: command.installments,
      acceptanceToken,
      acceptPersonalAuth,
      customerEmail: command.delivery.email,
    },
    card: {
      installments: command.installments,
      cardLast4: command.cardLast4 ?? null,
      cardExpMonth: command.cardExpMonth ?? null,
      cardExpYear: command.cardExpYear ?? null,
    },
  });
};
