import { GetProductByUidUseCase } from './application/use-cases/get-product-by-uid.use-case'
import { GetProductsUseCase } from './application/use-cases/get-products.use-case'
import { productRepository } from './infrastructure/product.repository'

export const getProducts = new GetProductsUseCase(productRepository)
export const getProductByUid = new GetProductByUidUseCase(productRepository)
