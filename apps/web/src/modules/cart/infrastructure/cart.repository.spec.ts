import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Cart, CartItem } from '../domain/cart'
import { cartRepository } from './cart.repository'

const KEY = 'forma-cart'

describe('cartRepository (sessionStorage)', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.restoreAllMocks()
  })

  it('returns an empty cart when nothing is stored', () => {
    expect(cartRepository.get().items).toHaveLength(0)
  })

  it('round-trips items through storage', () => {
    const cart = new Cart([new CartItem('uid-1', 'SKU-1', 'Tote', 1000, '/a.png', 2, 7)])
    cartRepository.save(cart)

    const loaded = cartRepository.get()
    expect(loaded.items).toHaveLength(1)
    expect(loaded.items[0]).toMatchObject({
      productUid: 'uid-1',
      sku: 'SKU-1',
      name: 'Tote',
      unitPrice: 1000,
      imageUrl: '/a.png',
      quantity: 2,
      maxQuantity: 7,
    })
  })

  it('drops non-finite maxQuantity on save (restored as infinity)', () => {
    const cart = new Cart([new CartItem('uid-1', 'SKU-1', 'Tote', 1000, '', 1)])
    cartRepository.save(cart)
    expect(cartRepository.get().items[0]?.maxQuantity).toBe(Number.POSITIVE_INFINITY)
  })

  it('returns an empty cart on malformed JSON', () => {
    sessionStorage.setItem(KEY, '{broken')
    expect(cartRepository.get().items).toHaveLength(0)
  })

  it('returns an empty cart when items field is missing', () => {
    sessionStorage.setItem(KEY, JSON.stringify({ nope: true }))
    expect(cartRepository.get().items).toHaveLength(0)
  })

  it('survives storage read failures', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(cartRepository.get().items).toHaveLength(0)
  })

  it('survives storage write failures', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    expect(() =>
      cartRepository.save(new Cart([new CartItem('u', 's', 'n', 1, '', 1)])),
    ).not.toThrow()
  })
})
