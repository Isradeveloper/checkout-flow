import type { CartRepositoryPort } from '../application/ports/persistence/cart.repository.port'
import { Cart, CartItem } from '../domain/cart'

const STORAGE_KEY = 'forma-cart'

type CartItemSnapshot = {
  productUid: string
  sku: string
  name: string
  unitPrice: number
  imageUrl: string
  quantity: number
  maxQuantity?: number
}

export const cartRepository: CartRepositoryPort = {
  get(): Cart {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY)
      if (!raw) return new Cart()

      const parsed = JSON.parse(raw) as { items?: CartItemSnapshot[] }
      const items = (parsed.items ?? []).map(
        (item) =>
          new CartItem(
            item.productUid,
            item.sku,
            item.name,
            item.unitPrice,
            item.imageUrl,
            item.quantity,
            item.maxQuantity ?? Number.POSITIVE_INFINITY,
          ),
      )

      return new Cart(items)
    } catch {
      return new Cart()
    }
  },

  save(cart: Cart): void {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          items: cart.items.map((item) => ({
            productUid: item.productUid,
            sku: item.sku,
            name: item.name,
            unitPrice: item.unitPrice,
            imageUrl: item.imageUrl,
            quantity: item.quantity,
            maxQuantity: Number.isFinite(item.maxQuantity) ? item.maxQuantity : undefined,
          })),
        }),
      )
    } catch {
      /* Session storage may be unavailable. */
    }
  },
}
