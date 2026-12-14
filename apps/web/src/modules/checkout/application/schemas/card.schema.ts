import {
  CARD_INSTALLMENT_OPTIONS,
  isCardInstallmentOption,
} from '@checkout-flow/catalog'
import {
  CARD_CVV_MESSAGE,
  CARD_EXPIRY_EXPIRED_MESSAGE,
  CARD_EXPIRY_FORMAT_MESSAGE,
  CARD_EXPIRY_PATTERN,
  CARD_NUMBER_MESSAGE,
  isCardExpiryValid,
  isCardNumberValid,
  isCvvValid,
  onlyDigits,
} from '@checkout-flow/validation'
import Joi from 'joi'
import type { CardDraft, CardField, CardFieldErrors } from '../../domain/card'
import { mapJoiFieldErrors, requiredText } from '@/shared/validation/joi'

export function createCardDraftSchema(now: Date = new Date()) {
  return Joi.object<CardDraft>({
    number: Joi.string()
      .required()
      .custom((value, helpers) => {
        const digits = onlyDigits(String(value))
        if (!isCardNumberValid(digits)) {
          return helpers.error('card.number')
        }
        return digits
      })
      .messages({
        'string.empty': 'Card number is required',
        'any.required': 'Card number is required',
        'card.number': CARD_NUMBER_MESSAGE,
      }),
    holderName: requiredText('Cardholder name')
      .min(5)
      .messages({
        'string.min': 'Cardholder name must be at least 5 characters',
      }),
    expiry: Joi.string()
      .trim()
      .required()
      .pattern(CARD_EXPIRY_PATTERN)
      .custom((value, helpers) => {
        if (!isCardExpiryValid(String(value), now)) {
          return helpers.error('card.expiry.expired')
        }
        return String(value).trim()
      })
      .messages({
        'string.empty': 'Expiry Date is required',
        'any.required': 'Expiry Date is required',
        'string.pattern.base': CARD_EXPIRY_FORMAT_MESSAGE,
        'card.expiry.expired': CARD_EXPIRY_EXPIRED_MESSAGE,
      }),
    cvv: Joi.string()
      .required()
      .custom((value, helpers) => {
        const digits = onlyDigits(String(value))
        if (!isCvvValid(digits)) {
          return helpers.error('card.cvv')
        }
        return digits
      })
      .messages({
        'string.empty': 'CVV is required',
        'any.required': 'CVV is required',
        'card.cvv': CARD_CVV_MESSAGE,
      }),
    installments: Joi.number()
      .integer()
      .required()
      .custom((value, helpers) => {
        if (!isCardInstallmentOption(Number(value))) {
          return helpers.error('card.installments')
        }
        return Number(value)
      })
      .messages({
        'any.required': 'Installments are required',
        'number.base': 'Installments are required',
        'card.installments': `Installments must be one of: ${CARD_INSTALLMENT_OPTIONS.join(', ')}`,
      }),
  }).required()
}

export function mapCardFieldErrors(error: Joi.ValidationError): CardFieldErrors {
  return mapJoiFieldErrors<CardField>(error)
}
