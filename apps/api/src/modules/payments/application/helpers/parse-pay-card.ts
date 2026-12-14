import { isCardInstallmentOption } from '@checkout-flow/catalog';
import {
  cardNumberLast4,
  isCardExpiryValid,
  isCardNumberValid,
  isCvvValid,
  onlyDigits,
  parseCardExpiry,
} from '@checkout-flow/validation';
import { err, ok, type Result } from 'neverthrow';
import {
  cardInvalid,
  type PaymentError,
} from '../../domain/errors/index.js';
import type { ChargeCardInput } from '../../domain/types/index.js';
import type { PayTransactionCardCommand } from '../commands/index.js';

export type ParsedPayCard = {
  chargeCard: ChargeCardInput;
  installments: number;
  cardLast4: string;
  cardExpMonth: number;
  cardExpYear: number;
};

export const parsePayCard = (
  card: PayTransactionCardCommand,
): Result<ParsedPayCard, PaymentError> => {
  const number = onlyDigits(card.number);
  if (!isCardNumberValid(number)) {
    return err(cardInvalid('Card number is invalid'));
  }

  if (!isCardExpiryValid(card.expiry)) {
    return err(cardInvalid('Card expiry is invalid or expired'));
  }

  const expiry = parseCardExpiry(card.expiry);
  if (!expiry) {
    return err(cardInvalid('Card expiry is invalid or expired'));
  }

  const cvv = onlyDigits(card.cvv);
  if (!isCvvValid(cvv)) {
    return err(cardInvalid('Card CVV is invalid'));
  }

  const holderName = card.holderName.trim();
  if (!holderName) {
    return err(cardInvalid('Card holder name is required'));
  }

  if (!isCardInstallmentOption(card.installments)) {
    return err(cardInvalid('Card installments are invalid'));
  }

  const last4 = cardNumberLast4(number);
  if (!last4) {
    return err(cardInvalid('Card number is invalid'));
  }

  return ok({
    chargeCard: {
      number,
      holderName,
      expMonth: expiry.month,
      expYear: expiry.year,
      cvv,
    },
    installments: card.installments,
    cardLast4: last4,
    cardExpMonth: expiry.month,
    cardExpYear: expiry.year,
  });
};
