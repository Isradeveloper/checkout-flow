import { ClearCheckoutDraftUseCase } from './application/use-cases/clear-checkout-draft.use-case'
import { GetCheckoutDraftUseCase } from './application/use-cases/get-checkout-draft.use-case'
import { SaveCheckoutDraftUseCase } from './application/use-cases/save-checkout-draft.use-case'
import { ValidateCardDraftUseCase } from './application/use-cases/validate-card-draft.use-case'
import { ValidateDeliveryDraftUseCase } from './application/use-cases/validate-delivery-draft.use-case'
import { checkoutDraftRepository } from './infrastructure/checkout-draft.repository'

export const validateDeliveryDraft = new ValidateDeliveryDraftUseCase()
export const validateCardDraft = new ValidateCardDraftUseCase()
export const getCheckoutDraft = new GetCheckoutDraftUseCase(checkoutDraftRepository)
export const saveCheckoutDraft = new SaveCheckoutDraftUseCase(checkoutDraftRepository)
export const clearCheckoutDraft = new ClearCheckoutDraftUseCase(checkoutDraftRepository)
