import { ok, type Result } from 'neverthrow'
import type { Cart } from '../../domain/cart'
import type { CartError } from '../../domain/errors/cart.errors'
import type { CartRepositoryPort } from '../ports/persistence/cart.repository.port'

export class GetCartUseCase {
  constructor(private readonly cartRepository: CartRepositoryPort) {}

  execute(): Result<Cart, CartError> {
    return ok(this.cartRepository.get())
  }
}
