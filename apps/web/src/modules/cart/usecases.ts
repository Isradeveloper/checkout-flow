import { AddProductToCartUseCase } from './application/use-cases/add-product-to-cart.use-case'
import { ClearCartUseCase } from './application/use-cases/clear-cart.use-case'
import { GetCartUseCase } from './application/use-cases/get-cart.use-case'
import { RemoveProductFromCartUseCase } from './application/use-cases/remove-product-from-cart.use-case'
import { SyncCartStockUseCase } from './application/use-cases/sync-cart-stock.use-case'
import { UpdateCartItemQuantityUseCase } from './application/use-cases/update-cart-item-quantity.use-case'
import { cartRepository } from './infrastructure/cart.repository'

export const getCart = new GetCartUseCase(cartRepository)
export const addProductToCart = new AddProductToCartUseCase(cartRepository)
export const updateCartItemQuantity = new UpdateCartItemQuantityUseCase(cartRepository)
export const removeProductFromCart = new RemoveProductFromCartUseCase(cartRepository)
export const clearCart = new ClearCartUseCase(cartRepository)
export const syncCartStock = new SyncCartStockUseCase(cartRepository)
