import {
  PHONE_E164_SPACED_MESSAGE,
  PHONE_E164_SPACED_PATTERN,
} from '@checkout-flow/validation'
import Joi from 'joi'
import { DIGITS_OR_EMPTY_PATTERN } from '@checkout-flow/validation'

const requiredMessages = (label: string) => ({
  'string.empty': `${label} is required`,
  'string.min': `${label} is required`,
  'any.required': `${label} is required`,
})

export const requiredText = (label: string) =>
  Joi.string().trim().min(1).required().messages(requiredMessages(label))

export const optionalText = () =>
  Joi.string().trim().allow('', null).empty('').default(null)

export const optionalDigits = (label: string) =>
  Joi.string()
    .trim()
    .pattern(DIGITS_OR_EMPTY_PATTERN)
    .allow(null)
    .empty('')
    .default(null)
    .messages({
      'string.pattern.base': `${label} must contain only numbers`,
    })

export const requiredEmail = (label = 'Email') =>
  Joi.string()
    .trim()
    .min(1)
    .required()
    .email({ tlds: { allow: false } })
    .messages({
      ...requiredMessages(label),
      'string.email': `Enter a valid ${label.toLowerCase()}`,
    })

export const requiredPhone = (label = 'Phone') =>
  requiredText(label)
    .pattern(PHONE_E164_SPACED_PATTERN)
    .messages({
      'string.pattern.base': PHONE_E164_SPACED_MESSAGE,
    })

export type FieldErrors<TField extends string = string> = Partial<Record<TField, string>>

export function mapJoiFieldErrors<TField extends string = string>(
  error: Joi.ValidationError,
): FieldErrors<TField> {
  const fieldErrors: FieldErrors<TField> = {}

  for (const detail of error.details) {
    const field = detail.path[0]
    if (typeof field !== 'string' || field in fieldErrors) continue
    fieldErrors[field as TField] = detail.message
  }

  return fieldErrors
}
