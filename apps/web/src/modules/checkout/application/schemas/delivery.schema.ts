import {
  COUNTRIES,
  IdentificationTypeCode,
  isIdentificationTypeCode,
} from '@checkout-flow/catalog'
import Joi from 'joi'
import type { DeliveryDraft, DeliveryField, DeliveryFieldErrors } from '../../domain/delivery'
import {
  mapJoiFieldErrors,
  optionalDigits,
  optionalText,
  requiredEmail,
  requiredPhone,
  requiredText,
} from '@/shared/validation/joi'

const identificationTypeCodes = Object.values(IdentificationTypeCode)
const countryIsoCodes = COUNTRIES.map((country) => country.isoCodeA2)

export const deliveryDraftSchema = Joi.object<DeliveryDraft>({
  firstName: requiredText('First name'),
  lastName: requiredText('Last name'),
  email: requiredEmail(),
  phone: requiredPhone(),
  identificationTypeCode: Joi.string()
    .trim()
    .required()
    .valid(...identificationTypeCodes)
    .custom((value, helpers) => {
      if (!isIdentificationTypeCode(String(value))) {
        return helpers.error('any.only')
      }
      return value
    })
    .messages({
      'string.empty': 'Identification type is required',
      'any.required': 'Identification type is required',
      'any.only': 'Select a valid identification type',
    }),
  identificationNumber: requiredText('Identification number'),
  address: requiredText('Address'),
  city: requiredText('City'),
  state: optionalText(),
  zip: optionalDigits('ZIP'),
  country: Joi.string()
    .trim()
    .required()
    .valid(...countryIsoCodes)
    .messages({
      'string.empty': 'Country is required',
      'any.required': 'Country is required',
      'any.only': 'Select a valid country',
    }),
}).required()

export function mapDeliveryFieldErrors(
  error: Joi.ValidationError,
): DeliveryFieldErrors {
  return mapJoiFieldErrors<DeliveryField>(error)
}
