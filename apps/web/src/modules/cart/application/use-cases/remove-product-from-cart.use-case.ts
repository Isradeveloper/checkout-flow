import { ok, type Result } from 'neverthrow'
import type { Cart } from '../../domain/cart'
import type { CartError } from '../../domain/errors/cart.errors'
import type { CartRepositoryPort } from '../ports/persistence/cart.repository.port'

export class RemoveProductFromCartUseCase {
  constructor(private readonly cartRepository: CartRepositoryPort) {}

  execute(productUid: string): Result<Cart, CartError> {
    const cart = this.cartRepository.get()
    const nextCart = cart.removeItem(productUid)
    this.cartRepository.save(nextCart)
    return ok(nextCart)
  }
}
