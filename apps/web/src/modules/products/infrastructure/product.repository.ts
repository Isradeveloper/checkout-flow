import { ResultAsync } from 'neverthrow'
import { productFetchFailed, productNotFound, type ProductError } from '../domain/errors/product.errors'
import type { ProductRepositoryPort } from '../application/ports/persistence/product.repository.port'
import { Product, ProductImage } from '../domain/product'
import axios from 'axios'
import { api } from '@/shared/infrastructure/http/api'


type ProductImageDto = {
  id: number
  uid: string
  url: string
}

type ProductDto = {
  id: number
  uid: string
  sku: string
  name: string
  description: string
  price: number
  stock: number
  images: ProductImageDto[]
}

type PaginatedProductResponse = {
  items: ProductDto[]
  pagination: {
    page: number
    pageSize: number
    totalItems: number
    totalPages: number
  }
}

function toProduct(dto: ProductDto): Product {
  const images = (dto.images ?? [])
    .filter((image) => Boolean(image.url?.trim()))
    .map((image) => new ProductImage(image.id, image.uid, image.url.trim()))

  return new Product(
    dto.id,
    dto.uid,
    dto.sku,
    dto.name,
    dto.description,
    Number(dto.price),
    dto.stock,
    images,
  )
}

function mapAxiosError(error: unknown): ProductError {
  if (axios.isAxiosError(error) && error.response?.status === 404) {
    return productNotFound()
  }

  return productFetchFailed()
}

export const productRepository: ProductRepositoryPort = {
  findAll(page = 1, pageSize = 10): ResultAsync<{ items: Product[]; total: number }, ProductError> {
    return ResultAsync.fromPromise(
      api.get<PaginatedProductResponse>(`/products?page=${page}&pageSize=${pageSize}`).then(
        ({ data }) => ({
          items: data.items.map(toProduct),
          total: data.pagination.totalItems,
        }),
      ),
      mapAxiosError,
    )
  },

  findByUid(uid: string): ResultAsync<Product, ProductError> {
    return ResultAsync.fromPromise(
      api.get<ProductDto>(`/products/${uid}`).then(({ data }) => toProduct(data)),
      mapAxiosError,
    )
  },
}
