import { err, ok, type Result } from 'neverthrow'
import type { Product } from '@/modules/products/domain/product'
import { CartItem, type Cart } from '../../domain/cart'
import {
  cartInvalidQuantity,
  cartNoMoreStock,
  cartOutOfStock,
  type CartError,
} from '../../domain/errors/cart.errors'
import type { CartRepositoryPort } from '../ports/persistence/cart.repository.port'

export type AddProductToCartResult = {
  cart: Cart
  addedQuantity: number
  productName: string
}

export class AddProductToCartUseCase {
  constructor(private readonly cartRepository: CartRepositoryPort) {}

  execute(product: Product, quantity: number): Result<AddProductToCartResult, CartError> {
    if (!product.isAvailable) {
      return err(cartOutOfStock())
    }

    if (quantity < 1) {
      return err(cartInvalidQuantity())
    }

    const cart = this.cartRepository.get()
    const previousQuantity =
      cart.items.find((item) => item.productUid === product.uid)?.quantity ?? 0

    const nextCart = cart.addItem(
      new CartItem(
        product.uid,
        product.sku,
        product.name,
        product.price,
        product.primaryImageUrl,
        quantity,
        product.stock,
      ),
      product.stock,
    )

    const nextQuantity =
      nextCart.items.find((item) => item.productUid === product.uid)?.quantity ?? previousQuantity
    const addedQuantity = nextQuantity - previousQuantity

    if (addedQuantity < 1) {
      return err(cartNoMoreStock(product.name))
    }

    this.cartRepository.save(nextCart)

    return ok({
      cart: nextCart,
      addedQuantity,
      productName: product.name,
    })
  }
}
