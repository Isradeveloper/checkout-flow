import { err, ok, type Result } from 'neverthrow'
import type { Cart } from '../../domain/cart'
import { cartStockUnavailable, type CartError } from '../../domain/errors/cart.errors'
import type { CartRepositoryPort } from '../ports/persistence/cart.repository.port'

export class UpdateCartItemQuantityUseCase {
  constructor(private readonly cartRepository: CartRepositoryPort) {}

  execute(
    productUid: string,
    quantity: number,
    maxStock: number | null,
  ): Result<Cart, CartError> {
    if (maxStock === null || !Number.isFinite(maxStock) || maxStock < 0) {
      return err(cartStockUnavailable())
    }

    const cart = this.cartRepository.get()
    const nextCart = cart.updateItemQuantity(productUid, quantity, maxStock)
    this.cartRepository.save(nextCart)
    return ok(nextCart)
  }
}
