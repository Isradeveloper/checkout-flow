import { ValidateCardDraftUseCase } from './application/use-cases/validate-card-draft.use-case'
import { ValidateDeliveryDraftUseCase } from './application/use-cases/validate-delivery-draft.use-case'

export const validateDeliveryDraft = new ValidateDeliveryDraftUseCase()
export const validateCardDraft = new ValidateCardDraftUseCase()
