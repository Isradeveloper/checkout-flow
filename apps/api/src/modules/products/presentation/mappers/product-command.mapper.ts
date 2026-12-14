import type {
  CreateProductCommand,
  ListProductsCommand,
  UpdateProductCommand,
} from '../../application/commands/index.js';
import type { CreateProductDto } from '../dtos/create-product.dto.js';
import type { ListProductsDto } from '../dtos/list-products.dto.js';
import type { UpdateProductBodyDto } from '../dtos/update-product.dto.js';

export const toCreateProductCommand = (
  dto: CreateProductDto,
): CreateProductCommand => ({
  name: dto.name,
  description: dto.description,
  price: dto.price,
  stock: dto.stock,
  images: dto.images,
});

export const toUpdateProductCommand = (
  uid: string,
  dto: UpdateProductBodyDto,
): UpdateProductCommand => ({
  uid,
  name: dto.name,
  description: dto.description,
  price: dto.price,
  stock: dto.stock,
  images: dto.images,
});

export const toListProductsCommand = (
  dto: ListProductsDto,
): ListProductsCommand => ({
  page: dto.page,
  pageSize: dto.pageSize,
});
