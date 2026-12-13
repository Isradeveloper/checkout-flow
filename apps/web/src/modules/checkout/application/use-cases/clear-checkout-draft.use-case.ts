import { ok, type Result } from 'neverthrow'
import type { CheckoutError } from '../../domain/errors/checkout.errors'
import type { CheckoutDraftRepositoryPort } from '../ports/persistence/checkout-draft.repository.port'

export class ClearCheckoutDraftUseCase {
  constructor(private readonly checkoutDraftRepository: CheckoutDraftRepositoryPort) {}

  execute(): Result<void, CheckoutError> {
    this.checkoutDraftRepository.clear()
    return ok(undefined)
  }
}
