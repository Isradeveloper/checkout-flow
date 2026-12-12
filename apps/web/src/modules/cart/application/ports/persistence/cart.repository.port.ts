import type { Cart } from '../../../domain/cart'

export interface CartRepositoryPort {
  get(): Cart
  save(cart: Cart): void
}
