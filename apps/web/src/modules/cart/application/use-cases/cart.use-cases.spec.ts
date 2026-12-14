import { describe, expect, it, vi } from 'vitest'
import { Cart, CartItem } from '../../domain/cart'
import { CartErrorCode } from '../../domain/errors/cart.errors'
import type { CartRepositoryPort } from '../ports/persistence/cart.repository.port'
import { Product } from '@/modules/products/domain/product'
import { AddProductToCartUseCase } from './add-product-to-cart.use-case'
import { ClearCartUseCase } from './clear-cart.use-case'
import { RemoveProductFromCartUseCase } from './remove-product-from-cart.use-case'
import { SyncCartCatalogUseCase } from './sync-cart-catalog.use-case'
import { SyncCartPricesUseCase } from './sync-cart-prices.use-case'
import { SyncCartStockUseCase } from './sync-cart-stock.use-case'
import { UpdateCartItemQuantityUseCase } from './update-cart-item-quantity.use-case'

type RepoWith = CartRepositoryPort & {
  get: ReturnType<typeof vi.fn<() => Cart>>
  save: ReturnType<typeof vi.fn<(cart: Cart) => void>>
}

function repoWith(cart: Cart): RepoWith {
  return {
    get: vi.fn<() => Cart>(() => cart),
    save: vi.fn<(cart: Cart) => void>(),
  }
}

function product(overrides: { stock?: number; price?: number } = {}) {
  return new Product(1, 'uid-1', 'SKU-1', 'Tote', 'Desc', overrides.price ?? 1000, overrides.stock ?? 5, [])
}

describe('AddProductToCartUseCase', () => {
  it('adds a product and reports the added quantity', () => {
    const repo = repoWith(new Cart())
    const result = new AddProductToCartUseCase(repo).execute(product(), 2)
    expect(result.isOk()).toBe(true)
    const value = result._unsafeUnwrap()
    expect(value.addedQuantity).toBe(2)
    expect(value.productName).toBe('Tote')
    expect(value.cart.items).toHaveLength(1)
    expect(repo.save).toHaveBeenCalledOnce()
  })

  it('rejects out-of-stock products', () => {
    const repo = repoWith(new Cart())
    const result = new AddProductToCartUseCase(repo).execute(product({ stock: 0 }), 1)
    expect(result._unsafeUnwrapErr().code).toBe(CartErrorCode.OUT_OF_STOCK)
    expect(repo.save).not.toHaveBeenCalled()
  })

  it('rejects invalid quantities', () => {
    const repo = repoWith(new Cart())
    const result = new AddProductToCartUseCase(repo).execute(product(), 0)
    expect(result._unsafeUnwrapErr().code).toBe(CartErrorCode.INVALID_QUANTITY)
  })

  it('rejects when no stock can be added (already at max)', () => {
    const cart = new Cart([new CartItem('uid-1', 'SKU-1', 'Tote', 1000, '', 5, 5)])
    const repo = repoWith(cart)
    const result = new AddProductToCartUseCase(repo).execute(product(), 1)
    expect(result._unsafeUnwrapErr().code).toBe(CartErrorCode.NO_MORE_STOCK)
    expect(repo.save).not.toHaveBeenCalled()
  })

  it('clamps the added quantity to available stock', () => {
    const repo = repoWith(new Cart())
    const result = new AddProductToCartUseCase(repo).execute(product({ stock: 3 }), 10)
    expect(result._unsafeUnwrap().addedQuantity).toBe(3)
  })
})

describe('UpdateCartItemQuantityUseCase', () => {
  it('updates and saves when stock is known', () => {
    const cart = new Cart([new CartItem('uid-1', 'SKU-1', 'Tote', 1000, '', 1, 10)])
    const repo = repoWith(cart)
    const result = new UpdateCartItemQuantityUseCase(repo).execute('uid-1', 4, 10)
    expect(result._unsafeUnwrap().items[0]?.quantity).toBe(4)
    expect(repo.save).toHaveBeenCalledOnce()
  })

  it.each([null, Number.NaN, Number.POSITIVE_INFINITY, -1])(
    'rejects unavailable stock (%s)',
    (maxStock) => {
      const repo = repoWith(new Cart())
      const result = new UpdateCartItemQuantityUseCase(repo).execute('uid-1', 2, maxStock)
      expect(result._unsafeUnwrapErr().code).toBe(CartErrorCode.STOCK_UNAVAILABLE)
      expect(repo.save).not.toHaveBeenCalled()
    },
  )
})

describe('Remove / Clear use cases', () => {
  it('removeProductFromCart removes and persists', () => {
    const cart = new Cart([new CartItem('uid-1', 'SKU-1', 'Tote', 1000, '', 1, 10)])
    const repo = repoWith(cart)
    const result = new RemoveProductFromCartUseCase(repo).execute('uid-1')
    expect(result._unsafeUnwrap().items).toHaveLength(0)
    expect(repo.save).toHaveBeenCalledOnce()
  })

  it('clearCart empties and persists', () => {
    const cart = new Cart([new CartItem('uid-1', 'SKU-1', 'Tote', 1000, '', 1, 10)])
    const repo = repoWith(cart)
    const result = new ClearCartUseCase(repo).execute()
    expect(result._unsafeUnwrap().items).toHaveLength(0)
    expect(repo.save).toHaveBeenCalledOnce()
  })
})

describe('Sync use cases', () => {
  const cartWithItem = () =>
    new Cart([new CartItem('uid-1', 'SKU-1', 'Tote', 1000, '', 3, 10)])

  it('syncCartStock saves only when the cart changed', () => {
    const repo = repoWith(cartWithItem())
    new SyncCartStockUseCase(repo).execute(new Map([['uid-1', 10]]))
    expect(repo.save).not.toHaveBeenCalled()

    const repo2 = repoWith(cartWithItem())
    new SyncCartStockUseCase(repo2).execute(new Map([['uid-1', 2]]))
    expect(repo2.save).toHaveBeenCalledOnce()
  })

  it('syncCartPrices saves only when the cart changed', () => {
    const repo = repoWith(cartWithItem())
    new SyncCartPricesUseCase(repo).execute(new Map([['uid-1', 2000]]))
    expect(repo.save).toHaveBeenCalledOnce()

    const repo2 = repoWith(cartWithItem())
    new SyncCartPricesUseCase(repo2).execute(new Map([['uid-1', 1000]]))
    expect(repo2.save).not.toHaveBeenCalled()
  })

  it('syncCartCatalog applies stock and price together', () => {
    const repo = repoWith(cartWithItem())
    const result = new SyncCartCatalogUseCase(repo).execute(
      new Map([['uid-1', 2]]),
      new Map([['uid-1', 1500]]),
    )
    const next = result._unsafeUnwrap()
    expect(next.items[0]?.quantity).toBe(2)
    expect(next.items[0]?.unitPrice).toBe(1500)
    expect(repo.save).toHaveBeenCalledOnce()
  })
})
