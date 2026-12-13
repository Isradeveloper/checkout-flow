import {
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

export const parsePayCard = (
  card: PayTransactionCardCommand,
): Result<ChargeCardInput, PaymentError> => {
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

  return ok({
    number,
    holderName,
    expMonth: expiry.month,
    expYear: expiry.year,
    cvv,
  });
};
