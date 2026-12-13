import { ok, type Result } from 'neverthrow'
import type { CheckoutError } from '../../domain/errors/checkout.errors'
import type {
  CheckoutDraftRepositoryPort,
  CheckoutDraftSnapshot,
} from '../ports/persistence/checkout-draft.repository.port'

export class GetCheckoutDraftUseCase {
  constructor(private readonly checkoutDraftRepository: CheckoutDraftRepositoryPort) {}

  execute(): Result<CheckoutDraftSnapshot | null, CheckoutError> {
    return ok(this.checkoutDraftRepository.get())
  }
}
