import axios from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getMock } = vi.hoisted(() => ({
  getMock: vi.fn<(url: string) => Promise<{ data: unknown }>>(),
}))

vi.mock('@/shared/infrastructure/http/api', () => ({
  api: { get: getMock },
}))

import { productRepository } from './product.repository'
import { ProductErrorCode } from '../domain/errors/product.errors'

const dto = {
  id: 7,
  uid: 'uid-7',
  sku: 'SKU-7',
  name: 'Tote',
  description: 'Desc',
  price: 12345,
  stock: 4,
  images: [
    { id: 1, uid: 'img-1', url: ' https://cdn.example/a.png ' },
    { id: 2, uid: 'img-2', url: '  ' },
  ],
}

function axiosError(status?: number) {
  const error = Object.assign(new Error('request failed'), { isAxiosError: true })
  if (status !== undefined) {
    ;(error as unknown as { response: unknown }).response = { status }
  }
  return error
}

describe('productRepository', () => {
  beforeEach(() => {
    getMock.mockReset()
    vi.spyOn(axios, 'isAxiosError').mockReturnValue(true)
  })

  it('findAll maps DTOs and pagination total', async () => {
    getMock.mockResolvedValue({
      data: { items: [dto], pagination: { page: 1, pageSize: 10, totalItems: 42, totalPages: 5 } },
    })

    const result = await productRepository.findAll(2, 10)
    expect(getMock).toHaveBeenCalledWith('/products?page=2&pageSize=10')
    const value = result._unsafeUnwrap()
    expect(value.total).toBe(42)
    expect(value.items[0]).toMatchObject({ uid: 'uid-7', name: 'Tote', price: 12345 })
    expect(value.items[0]?.imageUrls).toEqual(['https://cdn.example/a.png'])
  })

  it('findByUid maps a single product', async () => {
    getMock.mockResolvedValue({ data: dto })
    const result = await productRepository.findByUid('uid-7')
    expect(getMock).toHaveBeenCalledWith('/products/uid-7')
    expect(result._unsafeUnwrap().uid).toBe('uid-7')
  })

  it('maps 404 to PRODUCT_NOT_FOUND', async () => {
    getMock.mockRejectedValue(axiosError(404))
    const result = await productRepository.findByUid('missing')
    expect(result._unsafeUnwrapErr().code).toBe(ProductErrorCode.NOT_FOUND)
  })

  it('maps other failures to PRODUCT_FETCH_FAILED', async () => {
    getMock.mockRejectedValue(axiosError(500))
    const result = await productRepository.findAll()
    expect(result._unsafeUnwrapErr().code).toBe(ProductErrorCode.FETCH_FAILED)
  })

  it('maps non-axios whatevers to FETCH_FAILED', async () => {
    vi.spyOn(axios, 'isAxiosError').mockReturnValue(false)
    getMock.mockRejectedValue(new Error('boom'))
    const result = await productRepository.findByUid('uid-7')
    expect(result._unsafeUnwrapErr().code).toBe(ProductErrorCode.FETCH_FAILED)
  })
})
