import axios from 'axios'
import { ResultAsync } from 'neverthrow'
import { api } from '@/shared/infrastructure/http/api'
import type { ProductRepositoryPort } from '../application/ports/persistence/product.repository.port'
import {
  productFetchFailed,
  productNotFound,
  type ProductError,
} from '../domain/errors/product.errors'
import { Product, ProductImage } from '../domain/product'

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
  findAll(): ResultAsync<Product[], ProductError> {
    return ResultAsync.fromPromise(
      api.get<ProductDto[]>('/products').then(({ data }) => data.map(toProduct)),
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
