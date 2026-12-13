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

export const deliveryDraftSchema = Joi.object<DeliveryDraft>({
  firstName: requiredText('First name'),
  lastName: requiredText('Last name'),
  email: requiredEmail(),
  phone: requiredPhone(),
  address: requiredText('Address'),
  city: requiredText('City'),
  state: optionalText(),
  zip: optionalDigits('ZIP'),
  country: optionalText(),
}).required()

export function mapDeliveryFieldErrors(
  error: Joi.ValidationError,
): DeliveryFieldErrors {
  return mapJoiFieldErrors<DeliveryField>(error)
}
