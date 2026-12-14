import { ok, type Result } from 'neverthrow'
import type { Cart } from '../../domain/cart'
import type { CartError } from '../../domain/errors/cart.errors'
import type { CartRepositoryPort } from '../ports/persistence/cart.repository.port'

export class SyncCartPricesUseCase {
  constructor(private readonly cartRepository: CartRepositoryPort) {}

  execute(priceByUid: ReadonlyMap<string, number>): Result<Cart, CartError> {
    const cart = this.cartRepository.get()
    const nextCart = cart.syncPrices(priceByUid)
    if (nextCart !== cart) {
      this.cartRepository.save(nextCart)
    }
    return ok(nextCart)
  }
}
