import { ok, type Result } from 'neverthrow'
import type { Cart } from '../../domain/cart'
import type { CartError } from '../../domain/errors/cart.errors'
import type { CartRepositoryPort } from '../ports/persistence/cart.repository.port'

export class SyncCartStockUseCase {
  constructor(private readonly cartRepository: CartRepositoryPort) {}

  execute(
    stockByUid: ReadonlyMap<string, number>,
    priceByUid: ReadonlyMap<string, number> = new Map(),
  ): Result<Cart, CartError> {
    const cart = this.cartRepository.get()
    const nextCart = cart.syncStockLimits(stockByUid, priceByUid)
    if (nextCart !== cart) {
      this.cartRepository.save(nextCart)
    }
    return ok(nextCart)
  }
}
