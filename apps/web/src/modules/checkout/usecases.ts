import { ClearCheckoutDraftUseCase } from './application/use-cases/clear-checkout-draft.use-case'
import { GetAcceptanceTermsUseCase } from './application/use-cases/get-acceptance-terms.use-case'
import { GetCheckoutDraftUseCase } from './application/use-cases/get-checkout-draft.use-case'
import { PlaceOrderAndPayUseCase } from './application/use-cases/place-order-and-pay.use-case'
import { SaveCheckoutDraftUseCase } from './application/use-cases/save-checkout-draft.use-case'
import { TokenizeCardUseCase } from './application/use-cases/tokenize-card.use-case'
import { ValidateCardDraftUseCase } from './application/use-cases/validate-card-draft.use-case'
import { ValidateDeliveryDraftUseCase } from './application/use-cases/validate-delivery-draft.use-case'
import { checkoutDraftRepository } from './infrastructure/checkout-draft.repository'
import { checkoutPaymentRepository } from './infrastructure/checkout-payment.repository'
import { externalGatewayCardTokenizerRepository } from './infrastructure/external-gateway/external-gateway-card-tokenizer.repository'
import { externalGatewayMerchantAcceptanceRepository } from './infrastructure/external-gateway/external-gateway-merchant-acceptance.repository'

export const validateDeliveryDraft = new ValidateDeliveryDraftUseCase()
export const validateCardDraft = new ValidateCardDraftUseCase()
export const getCheckoutDraft = new GetCheckoutDraftUseCase(checkoutDraftRepository)
export const saveCheckoutDraft = new SaveCheckoutDraftUseCase(checkoutDraftRepository)
export const clearCheckoutDraft = new ClearCheckoutDraftUseCase(checkoutDraftRepository)
export const tokenizeCard = new TokenizeCardUseCase(validateCardDraft, externalGatewayCardTokenizerRepository)
export const getAcceptanceTerms = new GetAcceptanceTermsUseCase(externalGatewayMerchantAcceptanceRepository)
export const placeOrderAndPay = new PlaceOrderAndPayUseCase(
  checkoutPaymentRepository,
  validateDeliveryDraft,
)
